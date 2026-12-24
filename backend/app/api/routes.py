"""API endpoints for SignBridge backend."""

import base64
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional

import cv2
import numpy as np
from fastapi import APIRouter, Query, HTTPException
from pydantic import BaseModel

from app.core.config import settings
from app.detection.hand_detection import HandDetector
from app.recognition.gesture_recognition import (
    GestureRecognizer,
    TemporalStabilizer,
    GLOSSARY,
)

router = APIRouter()

# Shared singleton pipeline components
_detector: Optional[HandDetector] = None
_recognizer = GestureRecognizer(confidence_threshold=0.75)
_stabilizer = TemporalStabilizer(required_consecutive_frames=12, cooldown_seconds=1.6)


def get_detector() -> HandDetector:
    global _detector
    if _detector is None:
        _detector = HandDetector()
        _detector.load_model()
    return _detector


class FrameRequest(BaseModel):
    image: str  # Base64 encoded image (data:image/jpeg;base64,...)
    timestamp: Optional[float] = None


@router.get("/health", summary="Health Check")
async def health_check() -> Dict[str, Any]:
    """Returns the backend service health status, version, and module readiness."""
    return {
        "status": "ok",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "modules": {
            "hand_detection": "ready (MediaPipe Tasks HandLandmarker)",
            "stabilization": "initialized",
            "gesture_recognition": "initialized",
            "translation": "initialized"
        }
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
        "dialects": settings.SUPPORTED_DIALECTS
    }


@router.get("/glossary", summary="Documented Sign Language Glossary")
async def get_glossary() -> Dict[str, Any]:
    """Returns the documented glossary with recognition rules and implementation statuses."""
    return {
        "glossary": GLOSSARY,
        "stabilization_rules": {
            "required_consecutive_frames": 12,
            "cooldown_seconds": 1.6,
            "confidence_threshold": 0.75
        }
    }


@router.post("/recognize-frame", summary="Process Video Frame")
async def recognize_frame(payload: FrameRequest) -> Dict[str, Any]:
    """Processes an incoming base64 video frame through detection, recognition, and stabilization."""
    try:
        # Decode base64 image data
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

        raw_pred = {"gesture": "Unknown", "confidence": 0.0, "method": "geometric_rule"}
        landmarks_to_return = []

        if detection["detected"] and detection["hands"]:
            primary_hand = detection["hands"][0]
            landmarks_to_return = primary_hand["landmarks"]
            raw_pred = _recognizer.recognize(landmarks_to_return)

        # Apply temporal stabilization
        stabilized = _stabilizer.update(raw_pred, timestamp=payload.timestamp)

        return {
            "success": True,
            "detected": detection["detected"],
            "hand_count": detection["hand_count"],
            "hands": detection.get("hands", []),
            "landmarks": landmarks_to_return,
            "raw_prediction": raw_pred,
            "stabilized": stabilized
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "detected": False,
            "hand_count": 0,
            "hands": [],
            "landmarks": [],
            "raw_prediction": {"gesture": "Unknown", "confidence": 0.0},
            "stabilized": {
                "gesture": "Unknown",
                "is_stabilized": False,
                "is_new_event": False,
                "consecutive_frames": 0,
                "status": "error"
            }
        }


@router.post("/stabilizer/reset", summary="Reset Temporal Stabilizer")
async def reset_stabilizer() -> Dict[str, str]:
    """Resets the consecutive frame buffer and cooldown tracker."""
    _stabilizer.reset()
    return {"status": "stabilizer_reset"}
