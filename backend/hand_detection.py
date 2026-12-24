"""Standalone entrypoint and module interface for SignBridge Hand Detection.

Imports from app.detection.hand_detection for easy execution and testing:
    py hand_detection.py
"""

import sys
from pathlib import Path

# Ensure backend root is on sys.path
backend_dir = Path(__file__).resolve().parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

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

if __name__ == "__main__":
    print("=" * 65)
    print("SignBridge — Hand Landmark Detection (MediaPipe & OpenCV)")
    print("=" * 65)
    print("NOTE: Landmark detection extracts 21 geometric hand keypoints.")
    print("      It measures hand pose and DOES NOT automatically classify signs.")
    print("=" * 65)

    detector = HandDetector()
    try:
        detector.run_webcam_stream()
    except CameraError as err:
        print(f"\n[Camera Error]: {err}")
        print("\nNote: In environments without a connected webcam or display,")
        print("you can run the automated offline test:")
        print("    py -m tests.test_hand_detection")
    finally:
        detector.close()
