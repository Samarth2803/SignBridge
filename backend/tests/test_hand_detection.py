"""Automated unit and integration tests for SignBridge Hand Landmark Detection."""

import numpy as np
from app.detection.hand_detection import (
    HandDetector,
    CameraError,
    HAND_LANDMARK_NAMES,
    HAND_CONNECTIONS,
)


def test_hand_landmark_constants():
    """Verify standard 21 MediaPipe hand landmarks and connection structures."""
    assert len(HAND_LANDMARK_NAMES) == 21
    assert HAND_LANDMARK_NAMES[0] == "WRIST"
    assert HAND_LANDMARK_NAMES[4] == "THUMB_TIP"
    assert HAND_LANDMARK_NAMES[8] == "INDEX_FINGER_TIP"
    assert HAND_LANDMARK_NAMES[12] == "MIDDLE_FINGER_TIP"
    assert HAND_LANDMARK_NAMES[16] == "RING_FINGER_TIP"
    assert HAND_LANDMARK_NAMES[20] == "PINKY_TIP"

    assert len(HAND_CONNECTIONS) > 0
    # All connection indices must be within 0..20
    for start, end in HAND_CONNECTIONS:
        assert 0 <= start < 21
        assert 0 <= end < 21


def test_detector_initialization_and_model_loading():
    """Verify that detector loads the MediaPipe Tasks model properly."""
    detector = HandDetector()
    assert not detector.is_model_loaded
    detector.load_model()
    assert detector.is_model_loaded
    detector.close()
    assert not detector.is_model_loaded


def test_missing_hands_handling():
    """Verify handling when no hand is present in the frame."""
    detector = HandDetector()
    detector.load_model()

    # Blank black image with no hands
    blank_frame = np.zeros((480, 640, 3), dtype=np.uint8)
    result = detector.detect_from_frame(blank_frame)

    assert result["detected"] is False
    assert result["hand_count"] == 0
    assert result["hands"] == []
    assert "No hands detected" in result.get("message", "")
    assert "Landmark detection only extracts geometric hand pose" in result["note"]

    # Verify drawing on empty frame does not crash and returns same dimensions
    annotated = detector.draw_landmarks(blank_frame, result)
    assert annotated.shape == blank_frame.shape
    detector.close()


def test_invalid_and_corrupt_frames():
    """Verify graceful error handling for None and corrupted inputs."""
    detector = HandDetector()
    detector.load_model()

    # None input
    res_none = detector.detect_from_frame(None)
    assert res_none["detected"] is False
    assert "Invalid or empty image frame" in res_none["error"]

    # Empty array
    empty_arr = np.array([], dtype=np.uint8)
    res_empty = detector.detect_from_frame(empty_arr)
    assert res_empty["detected"] is False
    assert "Invalid or empty image frame" in res_empty["error"]

    detector.close()


def test_camera_error_handling():
    """Verify CameraError is properly raised when invalid camera index is requested."""
    detector = HandDetector()
    try:
        # Index 9999 is invalid on any standard machine
        detector.run_webcam_stream(camera_index=9999)
        assert False, "Expected CameraError was not raised."
    except CameraError as e:
        assert "Failed to open camera device index 9999" in str(e)
    finally:
        detector.close()


def test_synthetic_hand_landmarks_structure():
    """Verify structure and fields when mock landmarks are simulated through draw_landmarks."""
    detector = HandDetector()

    mock_landmarks = [
        {
            "index": i,
            "name": HAND_LANDMARK_NAMES[i],
            "x": 0.5,
            "y": 0.5,
            "z": 0.0,
            "pixel_x": 320,
            "pixel_y": 240,
        }
        for i in range(21)
    ]

    mock_detection = {
        "detected": True,
        "hand_count": 1,
        "hands": [
            {
                "hand_index": 0,
                "handedness": "Right",
                "handedness_confidence": 0.98,
                "landmark_count": 21,
                "landmarks": mock_landmarks,
            }
        ],
        "note": "Landmark detection only extracts geometric hand pose; sign recognition requires gesture classification."
    }

    test_frame = np.zeros((480, 640, 3), dtype=np.uint8)
    annotated = detector.draw_landmarks(test_frame, mock_detection)
    assert annotated.shape == test_frame.shape

    # Pixel should be modified by drawing keypoints
    assert np.any(annotated > 0)
    detector.close()


if __name__ == "__main__":
    test_hand_landmark_constants()
    print("test_hand_landmark_constants: PASS")
    test_detector_initialization_and_model_loading()
    print("test_detector_initialization_and_model_loading: PASS")
    test_missing_hands_handling()
    print("test_missing_hands_handling: PASS")
    test_invalid_and_corrupt_frames()
    print("test_invalid_and_corrupt_frames: PASS")
    test_camera_error_handling()
    print("test_camera_error_handling: PASS")
    test_synthetic_hand_landmarks_structure()
    print("test_synthetic_hand_landmarks_structure: PASS")
    print("\nAll hand detection tests passed successfully!")
