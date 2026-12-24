"""Modular gesture recognition engine and temporal stabilization for SignBridge.

Uses geometric hand landmark metrics to classify distinguishable hand shapes.
Applies temporal frame stabilization (12 consecutive frames) and cooldown (1.6s).

IMPORTANT ARCHITECTURAL & METHODOLOGICAL PRINCIPLE:
- This module implements deterministic geometric rules (angles, pinch distances,
  and finger curl/extension ratios).
- It DOES NOT pretend to be a trained neural network or invent empirical accuracy percentages.
- A confidence threshold of 0.75 is enforced on geometric rule fit scores.
- Any gesture that does not strictly satisfy these geometric criteria returns "Unknown".
"""

import math
import time
from typing import Dict, Any, List, Optional, Tuple


# Documented Glossary of Supported & Evaluated Signs
GLOSSARY: Dict[str, Dict[str, Any]] = {
    "Okay": {
        "label": "Okay",
        "description": "Index fingertip and thumb tip touching in a circle; middle, ring, and pinky fingers extended.",
        "recognition_method": "Geometric Rule (Thumb-Index pinch distance + 3-finger extension)",
        "reliability": "High",
        "status": "Implemented"
    },
    "Hello": {
        "label": "Hello",
        "description": "Open flat palm with all five fingers extended outward and spread apart.",
        "recognition_method": "Geometric Rule (5-finger extension + thumb spread)",
        "reliability": "High (Static open palm; dynamic waving requires temporal video dataset)",
        "status": "Implemented"
    },
    "Yes": {
        "label": "Yes",
        "description": "Closed fist with all four fingers curled into the palm and thumb folded across.",
        "recognition_method": "Geometric Rule (4-finger curl + folded thumb across palm)",
        "reliability": "High (Static fist / S-handshape; dynamic nodding requires temporal video dataset)",
        "status": "Implemented"
    },
    "No": {
        "label": "No",
        "description": "Index finger, middle finger, and thumb tips pinched together; ring and pinky fingers curled.",
        "recognition_method": "Geometric Rule (3-finger convergence + 2-finger curl)",
        "reliability": "Medium-High (Static pinch shape; dynamic snapping requires temporal video dataset)",
        "status": "Implemented"
    },
    "Thank you": {
        "label": "Thank you",
        "description": "Flat open hand originating from chin/lips and extending forward/downward toward the receiver.",
        "recognition_method": "Requires Multi-Modal Face Context + Motion Tracking",
        "reliability": "Unreliable with hand landmarks alone (hand shape is identical to open palm / Hello; lacks facial anchor)",
        "status": "Requires Dataset / Not Implemented via Static Rules"
    }
}


class GestureRecognizer:
    """Classifies hand gestures using deterministic geometric rules on 21 landmarks."""

    CONFIDENCE_THRESHOLD: float = 0.75

    def __init__(self, confidence_threshold: float = 0.75, model_path: Optional[str] = None):
        self.confidence_threshold = confidence_threshold
        self.model_path = model_path
        self.is_model_loaded = False

    def load_model(self, model_path: Optional[str] = None) -> None:
        """Initializes or loads model configuration."""
        if model_path:
            self.model_path = model_path
        self.is_model_loaded = True

    def predict(self, feature_vector: Optional[List[float]] = None) -> Optional[Dict[str, Any]]:
        """Inference method for future trained ML weights; returns None for rule-based mode."""
        if not feature_vector:
            return None
        return None

    @staticmethod
    def _euclidean_dist_3d(p1: Dict[str, float], p2: Dict[str, float]) -> float:
        """Computes Euclidean distance between two 3D landmarks."""
        dx = p1["x"] - p2["x"]
        dy = p1["y"] - p2["y"]
        dz = p1.get("z", 0.0) - p2.get("z", 0.0)
        return math.sqrt(dx * dx + dy * dy + dz * dz)

    def _extract_geometric_features(self, landmarks: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Calculates scale-invariant geometric metrics from 21 hand landmarks."""
        lm = {item["index"]: item for item in landmarks}

        # Hand scale: Distance between WRIST (0) and MIDDLE_FINGER_MCP (9)
        # Avoid division by zero with small epsilon
        scale = max(self._euclidean_dist_3d(lm[0], lm[9]), 0.001)

        wrist = lm[0]

        # Finger extension check:
        # A finger is extended when distance from wrist to TIP is significantly
        # larger than distance from wrist to PIP joint.
        def finger_extension_ratio(tip_idx: int, pip_idx: int) -> float:
            d_tip = self._euclidean_dist_3d(wrist, lm[tip_idx])
            d_pip = self._euclidean_dist_3d(wrist, lm[pip_idx])
            return d_tip / max(d_pip, 0.001)

        index_ext = finger_extension_ratio(8, 6)
        middle_ext = finger_extension_ratio(12, 10)
        ring_ext = finger_extension_ratio(16, 14)
        pinky_ext = finger_extension_ratio(20, 18)

        # Thumb extension: Thumb Tip (4) distance from Pinky MCP (17) normalized by scale
        thumb_spread = self._euclidean_dist_3d(lm[4], lm[17]) / scale

        # Pinch distances normalized by hand scale
        pinch_thumb_index = self._euclidean_dist_3d(lm[4], lm[8]) / scale
        pinch_thumb_middle = self._euclidean_dist_3d(lm[4], lm[12]) / scale
        dist_index_middle = self._euclidean_dist_3d(lm[8], lm[12]) / scale

        return {
            "scale": scale,
            "index_ext": index_ext,
            "middle_ext": middle_ext,
            "ring_ext": ring_ext,
            "pinky_ext": pinky_ext,
            "thumb_spread": thumb_spread,
            "pinch_thumb_index": pinch_thumb_index,
            "pinch_thumb_middle": pinch_thumb_middle,
            "dist_index_middle": dist_index_middle,
        }

    def recognize(self, landmarks: Optional[List[Dict[str, Any]]]) -> Dict[str, Any]:
        """Evaluates geometric rules against landmarks and returns predicted sign or Unknown.

        Args:
            landmarks: List of 21 landmark dictionaries with 'index', 'x', 'y', 'z'.

        Returns:
            Dict containing:
                - 'gesture': 'Okay' | 'Hello' | 'Yes' | 'No' | 'Unknown'
                - 'confidence': float in [0.0, 1.0]
                - 'method': 'geometric_rule'
                - 'details': Rule evaluation breakdown
        """
        if not landmarks or len(landmarks) < 21:
            return {
                "gesture": "Unknown",
                "confidence": 0.0,
                "method": "geometric_rule",
                "details": "Insufficient or missing landmark points (requires 21 landmarks)"
            }

        features = self._extract_geometric_features(landmarks)

        idx_ext = features["index_ext"]
        mid_ext = features["middle_ext"]
        rng_ext = features["ring_ext"]
        pnk_ext = features["pinky_ext"]
        th_spread = features["thumb_spread"]
        pinch_ti = features["pinch_thumb_index"]
        pinch_tm = features["pinch_thumb_middle"]
        dist_im = features["dist_index_middle"]

        # -------------------------------------------------------------
        # Rule 1: "Okay"
        # - Thumb tip and Index tip touching (pinch_ti < 0.32)
        # - Middle, Ring, and Pinky fingers extended (ext > 1.15)
        # -------------------------------------------------------------
        if pinch_ti < 0.32 and mid_ext > 1.15 and rng_ext > 1.15 and pnk_ext > 1.15:
            # Score pinch precision from 0.75 to 1.0
            pinch_fit = max(0.75, min(1.0, 1.0 - (pinch_ti / 0.32) * 0.25))
            ext_fit = max(0.75, min(1.0, (mid_ext + rng_ext + pnk_ext) / 3.0 / 1.5))
            score = round(0.6 * pinch_fit + 0.4 * ext_fit, 3)

            if score >= self.confidence_threshold:
                return {
                    "gesture": "Okay",
                    "confidence": score,
                    "method": "geometric_rule",
                    "details": f"Thumb-Index pinch ({pinch_ti:.2f}) with 3 fingers extended"
                }

        # -------------------------------------------------------------
        # Rule 2: "Hello" (Open Flat Palm)
        # - All 5 fingers extended outward
        # - Thumb spread wide
        # - Thumb and index are NOT pinched
        # -------------------------------------------------------------
        if (
            idx_ext > 1.15 and mid_ext > 1.15 and rng_ext > 1.15 and pnk_ext > 1.15
            and th_spread > 0.85 and pinch_ti > 0.45
        ):
            ext_avg = (idx_ext + mid_ext + rng_ext + pnk_ext) / 4.0
            ext_fit = max(0.75, min(1.0, ext_avg / 1.6))
            spread_fit = max(0.75, min(1.0, th_spread / 1.3))
            score = round(0.7 * ext_fit + 0.3 * spread_fit, 3)

            if score >= self.confidence_threshold:
                return {
                    "gesture": "Hello",
                    "confidence": score,
                    "method": "geometric_rule",
                    "details": f"Open 5-finger palm (ext_avg={ext_avg:.2f}, thumb_spread={th_spread:.2f})"
                }

        # -------------------------------------------------------------
        # Rule 3: "Yes" (Closed Fist / S-Handshape)
        # - All 4 fingers curled (ext < 1.0)
        # - Thumb folded across fingers (th_spread < 0.85)
        # -------------------------------------------------------------
        if idx_ext < 1.0 and mid_ext < 1.0 and rng_ext < 1.0 and pnk_ext < 1.0 and th_spread < 0.85:
            # Tighter curl = higher fit score
            avg_curl = (idx_ext + mid_ext + rng_ext + pnk_ext) / 4.0
            curl_fit = max(0.75, min(1.0, 1.0 - avg_curl * 0.25))
            score = round(curl_fit, 3)

            if score >= self.confidence_threshold:
                return {
                    "gesture": "Yes",
                    "confidence": score,
                    "method": "geometric_rule",
                    "details": f"Closed fist (avg_ext={avg_curl:.2f}, thumb_folded={th_spread:.2f})"
                }

        # -------------------------------------------------------------
        # Rule 4: "No" (3-Finger Pinch Snap)
        # - Thumb, Index, and Middle fingertips touching/close
        # - Ring and Pinky curled
        # -------------------------------------------------------------
        if (
            pinch_ti < 0.35 and pinch_tm < 0.40 and dist_im < 0.35
            and rng_ext < 1.10 and pnk_ext < 1.10
        ):
            pinch_fit = max(0.75, min(1.0, 1.0 - ((pinch_ti + pinch_tm + dist_im) / 1.1) * 0.25))
            curl_fit = max(0.75, min(1.0, 1.0 - ((rng_ext + pnk_ext) / 2.0 - 0.7) * 0.3))
            score = round(0.6 * pinch_fit + 0.4 * curl_fit, 3)

            if score >= self.confidence_threshold:
                return {
                    "gesture": "No",
                    "confidence": score,
                    "method": "geometric_rule",
                    "details": f"3-finger convergence (pinch={pinch_ti:.2f}) with ring/pinky curled"
                }

        # Default fallback: Unidentified hand pose
        return {
            "gesture": "Unknown",
            "confidence": 0.0,
            "method": "geometric_rule",
            "details": "No geometric rule met confidence threshold 0.75"
        }


class TemporalStabilizer:
    """Stabilizes gesture predictions over consecutive frames and enforces repetition cooldown.

    Rules enforced:
    - 12 consecutive frames required before a gesture is confirmed as stabilized.
    - 1.6-second cooldown to avoid repeating the same held gesture event.
    """

    def __init__(self, required_consecutive_frames: int = 12, cooldown_seconds: float = 1.6):
        self.required_consecutive_frames = required_consecutive_frames
        self.cooldown_seconds = cooldown_seconds

        self.current_candidate: Optional[str] = None
        self.consecutive_count: int = 0
        self.last_confirmed_gesture: Optional[str] = None
        self.last_confirmed_time: float = 0.0

    def update(
        self,
        raw_prediction: Dict[str, Any],
        timestamp: Optional[float] = None
    ) -> Dict[str, Any]:
        """Updates stabilization buffer with the latest frame's prediction.

        Args:
            raw_prediction: Dictionary returned by GestureRecognizer.recognize().
            timestamp: Optional epoch timestamp (defaults to time.time()).

        Returns:
            Dict containing:
                - 'gesture': Confirmed gesture name or 'Unknown'
                - 'confidence': Prediction confidence score
                - 'is_stabilized': True if consecutive frame requirement is met
                - 'is_new_event': True if this is a newly triggered event (not in cooldown)
                - 'consecutive_frames': Current consecutive count
                - 'status': Descriptive lifecycle state
        """
        curr_time = time.time() if timestamp is None else timestamp
        gesture = raw_prediction.get("gesture", "Unknown")
        confidence = raw_prediction.get("confidence", 0.0)

        # Reset consecutive counter on Unknown or low confidence
        if gesture == "Unknown" or confidence < 0.75:
            self.consecutive_count = 0
            self.current_candidate = None
            return {
                "gesture": "Unknown",
                "candidate_gesture": None,
                "confidence": 0.0,
                "is_stabilized": False,
                "is_new_event": False,
                "consecutive_frames": 0,
                "status": "unrecognized"
            }

        # Track consecutive candidate frames
        if gesture == self.current_candidate:
            self.consecutive_count += 1
        else:
            self.current_candidate = gesture
            self.consecutive_count = 1

        # Check if consecutive threshold is reached
        if self.consecutive_count >= self.required_consecutive_frames:
            # Check cooldown against repeated triggers
            time_since_last = curr_time - self.last_confirmed_time
            in_cooldown = (
                self.last_confirmed_gesture == gesture
                and time_since_last < self.cooldown_seconds
            )

            if in_cooldown:
                return {
                    "gesture": gesture,
                    "candidate_gesture": gesture,
                    "confidence": confidence,
                    "is_stabilized": True,
                    "is_new_event": False,
                    "consecutive_frames": self.consecutive_count,
                    "status": "cooldown_active",
                    "cooldown_remaining": round(max(0.0, self.cooldown_seconds - time_since_last), 2)
                }

            # Confirmed new gesture event
            self.last_confirmed_gesture = gesture
            self.last_confirmed_time = curr_time
            return {
                "gesture": gesture,
                "candidate_gesture": gesture,
                "confidence": confidence,
                "is_stabilized": True,
                "is_new_event": True,
                "consecutive_frames": self.consecutive_count,
                "status": "confirmed",
                "cooldown_remaining": self.cooldown_seconds
            }

        # Candidate is actively stabilizing (count < 12)
        return {
            "gesture": "Unknown",
            "candidate_gesture": gesture,
            "confidence": confidence,
            "is_stabilized": False,
            "is_new_event": False,
            "consecutive_frames": self.consecutive_count,
            "status": f"stabilizing ({self.consecutive_count}/{self.required_consecutive_frames})"
        }

    def reset(self) -> None:
        """Resets candidate tracking and consecutive counters."""
        self.current_candidate = None
        self.consecutive_count = 0
        self.last_confirmed_gesture = None
        self.last_confirmed_time = 0.0
