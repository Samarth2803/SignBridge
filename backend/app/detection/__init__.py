"""Hand detection module for SignBridge.

Provides MediaPipe Tasks HandLandmarker integration and OpenCV utilities.
"""

from app.detection.hand_detection import (
    HandDetector,
    CameraError,
    HAND_LANDMARK_NAMES,
    HAND_CONNECTIONS,
)

__all__ = [
    "HandDetector",
    "CameraError",
    "HAND_LANDMARK_NAMES",
    "HAND_CONNECTIONS",
]
