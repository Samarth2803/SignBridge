"""API endpoints for SignBridge backend."""

import base64
import time
from datetime import datetime, timezone
from typing import Dict, Any, Optional

import cv2
import numpy as np
from fastapi import APIRouter, Query
from pydantic import BaseModel

from app.core.config import settings
from app.detection.hand_detection import HandDetector
from app.recognition.gesture_recognition import (
    GestureRecognizer,
    TemporalStabilizer,
    GLOSSARY,
)
from app.translation.translator import DialectTranslator

router = APIRouter()

# Shared singleton pipeline components
_detector: Optional[HandDetector] = None
_recognizer = GestureRecognizer(confidence_threshold=0.75)
_stabilizer = TemporalStabilizer(required_consecutive_frames=12, cooldown_seconds=1.6)
_translator = DialectTranslator(default_source_dialect="ASL", default_target_dialect="ISL")

# Real runtime telemetry counters (no fabricated metrics)
_started_at = time.time()
_stats: Dict[str, Any] = {
    "frames_processed": 0,
    "hands_detected_frames": 0,
    "confirmed_events": 0,
    "last_confirmed_gesture": None,
    "last_inference_ms": 0.0,
}


def get_detector() -> HandDetector:
    global _detector
    if _detector is None:
        _detector = HandDetector()
        _detector.load_model()
    return _detector


def warmup_detector() -> bool:
    """Pre-loads the MediaPipe HandLandmarker model during server startup."""
    try:
        get_detector()
        return True
    except Exception:
        return False


class FrameRequest(BaseModel):
    image: str  # Base64 encoded image (data:image/jpeg;base64,...)
    timestamp: Optional[float] = None
    language: Optional[str] = "en"
    dialect: Optional[str] = "ASL"


@router.get("/health", summary="Health Check")
async def health_check() -> Dict[str, Any]:
    """Returns the backend service health status, version, and module readiness."""
    model_loaded = bool(_detector is not None and _detector.is_model_loaded)
    return {
        "status": "ok",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "modules": {
            "hand_detection": (
                "ready (MediaPipe Tasks HandLandmarker)"
                if model_loaded
                else "ready (lazy-load on first frame)"
            ),
            "stabilization": "initialized",
            "gesture_recognition": "initialized",
            "translation": "initialized",
        },
        "model_loaded": model_loaded,
    }


@router.get("/metrics", summary="Runtime Session Metrics")
async def get_metrics() -> Dict[str, Any]:
    """Returns live runtime counters observed by this backend process."""
    return {
        "uptime_seconds": round(time.time() - _started_at, 1),
        "frames_processed": _stats["frames_processed"],
        "hands_detected_frames": _stats["hands_detected_frames"],
        "confirmed_events": _stats["confirmed_events"],
        "last_confirmed_gesture": _stats["last_confirmed_gesture"],
        "last_inference_ms": _stats["last_inference_ms"],
        "model_loaded": bool(_detector is not None and _detector.is_model_loaded),
    }


@router.get("/signs", summary="List Supported Sign Labels")
async def get_supported_signs(
    dialect: Optional[str] = Query(default=None, description="Optional dialect filter (e.g., ASL, ISL, BSL)")
) -> Dict[str, Any]:
    """Returns the catalog of supported sign labels and metadata."""
    signs = settings.SUPPORTED_SIGNS
    dialect_str = dialect if isinstance(dialect, str) else None
    if dialect_str:
        dialect_upper = dialect_str.upper()
        signs = [s for s in signs if dialect_upper in s.get("supported_dialects", [])]

    labels = [s["label"] for s in signs]

    return {
        "total": len(signs),
        "labels": labels,
        "signs": signs,
        "dialects": settings.SUPPORTED_DIALECTS,
        "languages": settings.SUPPORTED_LANGUAGES,
    }


@router.get("/glossary", summary="Documented Sign Language Glossary")
async def get_glossary() -> Dict[str, Any]:
    """Returns the documented glossary with recognition rules and implementation statuses."""
    return {
        "glossary": GLOSSARY,
        "stabilization_rules": {
            "required_consecutive_frames": 12,
            "cooldown_seconds": 1.6,
            "confidence_threshold": 0.75,
        },
    }


@router.get("/translate", summary="Translate Sign Token (EN / Marathi)")
async def translate_gesture(
    gesture: str = Query(..., description="Sign or gesture label (e.g., Okay, Hello, Yes, No)"),
    language: str = Query(default="en", description="Target language code: en or mr"),
    source_dialect: str = Query(default="ASL", description="Source sign dialect code"),
    target_dialect: str = Query(default="ISL", description="Target sign dialect code"),
) -> Dict[str, Any]:
    """Translates a sign token into English and Marathi (मराठी) with dialect metadata."""
    result = _translator.translate(gesture, language=language)
    dialect_info = _translator.translate_sign(
        gesture,
        source_dialect=source_dialect.upper(),
        target_dialect=target_dialect.upper(),
    )
    return {
        **result,
        "dialect": dialect_info,
    }


@router.post("/recognize-frame", summary="Process Video Frame")
async def recognize_frame(payload: FrameRequest) -> Dict[str, Any]:
    """Processes an incoming base64 video frame through detection, recognition, stabilization, and translation."""
    t0 = time.perf_counter()
    try:
        image_data = payload.image
        if "," in image_data:
            image_data = image_data.split(",", 1)[1]

        image_bytes = base64.b64decode(image_data)
        np_arr = np.frombuffer(image_bytes, np.uint8)
        frame_bgr = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        if frame_bgr is None or frame_bgr.size == 0:
            raise ValueError("Failed to decode image from provided payload.")

        detector = get_detector()
        detection = detector.detect_from_frame(frame_bgr)

        raw_pred: Dict[str, Any] = {
            "gesture": "Unknown",
            "confidence": 0.0,
            "method": "geometric_rule",
            "details": "No hand detected in frame",
        }
        landmarks_to_return = []
        primary_handedness = None

        if detection["detected"] and detection["hands"]:
            primary_hand = detection["hands"][0]
            landmarks_to_return = primary_hand["landmarks"]
            primary_handedness = primary_hand.get("handedness")
            raw_pred = _recognizer.recognize(landmarks_to_return)
            _stats["hands_detected_frames"] += 1

        # Apply temporal stabilization
        stabilized = _stabilizer.update(raw_pred, timestamp=payload.timestamp)

        # Live bilingual translation for active/confirmed gesture
        target_lang = payload.language if isinstance(payload.language, str) else "en"
        gesture_for_translation = (
            stabilized["gesture"]
            if stabilized.get("gesture") and stabilized["gesture"] != "Unknown"
            else stabilized.get("candidate_gesture") or "Unknown"
        )
        translation = _translator.translate(gesture_for_translation, language=target_lang)

        # Record real process telemetry
        inference_ms = round((time.perf_counter() - t0) * 1000.0, 1)
        _stats["frames_processed"] += 1
        _stats["last_inference_ms"] = inference_ms
        if stabilized.get("is_new_event") and stabilized.get("is_stabilized"):
            _stats["confirmed_events"] += 1
            _stats["last_confirmed_gesture"] = stabilized.get("gesture")

        return {
            "success": True,
            "detected": detection["detected"],
            "hand_count": detection["hand_count"],
            "primary_handedness": primary_handedness,
            "hands": detection.get("hands", []),
            "landmarks": landmarks_to_return,
            "raw_prediction": raw_pred,
            "stabilized": stabilized,
            "translation": translation,
            "inference_ms": inference_ms,
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "detected": False,
            "hand_count": 0,
            "primary_handedness": None,
            "hands": [],
            "landmarks": [],
            "raw_prediction": {
                "gesture": "Unknown",
                "confidence": 0.0,
                "details": str(e),
            },
            "stabilized": {
                "gesture": "Unknown",
                "is_stabilized": False,
                "is_new_event": False,
                "consecutive_frames": 0,
                "status": "error",
            },
            "translation": _translator.translate("Unknown", language="en"),
            "inference_ms": round((time.perf_counter() - t0) * 1000.0, 1),
        }


@router.post("/stabilizer/reset", summary="Reset Temporal Stabilizer")
async def reset_stabilizer() -> Dict[str, str]:
    """Resets the consecutive frame buffer and cooldown tracker."""
    _stabilizer.reset()
    return {"status": "stabilizer_reset"}
