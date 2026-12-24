"""Unit tests for SignBridge Gesture Recognition and Temporal Stabilization."""

from app.recognition.gesture_recognition import (
    GestureRecognizer,
    TemporalStabilizer,
    GLOSSARY,
)


def _build_landmarks(
    index_tip_y: float = 0.25,
    middle_tip_y: float = 0.25,
    ring_tip_y: float = 0.25,
    pinky_tip_y: float = 0.25,
    thumb_tip: tuple = (0.35, 0.50, 0.0),
    index_tip_x: float = 0.45,
    middle_tip_x: float = 0.50,
) -> list:
    """Helper to generate a 21-landmark mock hand with customizable coordinates."""
    # Base wrist at bottom center
    wrist = {"index": 0, "name": "WRIST", "x": 0.50, "y": 0.80, "z": 0.0}

    # Thumb: 1: CMC, 2: MCP, 3: IP, 4: TIP
    thumb = [
        {"index": 1, "name": "THUMB_CMC", "x": 0.45, "y": 0.72, "z": 0.0},
        {"index": 2, "name": "THUMB_MCP", "x": 0.40, "y": 0.65, "z": 0.0},
        {"index": 3, "name": "THUMB_IP", "x": 0.38, "y": 0.58, "z": 0.0},
        {"index": 4, "name": "THUMB_TIP", "x": thumb_tip[0], "y": thumb_tip[1], "z": thumb_tip[2]},
    ]

    # Index: 5: MCP, 6: PIP, 7: DIP, 8: TIP
    index = [
        {"index": 5, "name": "INDEX_FINGER_MCP", "x": 0.45, "y": 0.58, "z": 0.0},
        {"index": 6, "name": "INDEX_FINGER_PIP", "x": 0.45, "y": 0.46, "z": 0.0},
        {"index": 7, "name": "INDEX_FINGER_DIP", "x": 0.45, "y": 0.36, "z": 0.0},
        {"index": 8, "name": "INDEX_FINGER_TIP", "x": index_tip_x, "y": index_tip_y, "z": 0.0},
    ]

    # Middle: 9: MCP, 10: PIP, 11: DIP, 12: TIP
    middle = [
        {"index": 9, "name": "MIDDLE_FINGER_MCP", "x": 0.50, "y": 0.56, "z": 0.0},
        {"index": 10, "name": "MIDDLE_FINGER_PIP", "x": 0.50, "y": 0.44, "z": 0.0},
        {"index": 11, "name": "MIDDLE_FINGER_DIP", "x": 0.50, "y": 0.34, "z": 0.0},
        {"index": 12, "name": "MIDDLE_FINGER_TIP", "x": middle_tip_x, "y": middle_tip_y, "z": 0.0},
    ]

    # Ring: 13: MCP, 14: PIP, 15: DIP, 16: TIP
    ring = [
        {"index": 13, "name": "RING_FINGER_MCP", "x": 0.55, "y": 0.58, "z": 0.0},
        {"index": 14, "name": "RING_FINGER_PIP", "x": 0.55, "y": 0.46, "z": 0.0},
        {"index": 15, "name": "RING_FINGER_DIP", "x": 0.55, "y": 0.36, "z": 0.0},
        {"index": 16, "name": "RING_FINGER_TIP", "x": 0.55, "y": ring_tip_y, "z": 0.0},
    ]

    # Pinky: 17: MCP, 18: PIP, 19: DIP, 20: TIP
    pinky = [
        {"index": 17, "name": "PINKY_MCP", "x": 0.60, "y": 0.62, "z": 0.0},
        {"index": 18, "name": "PINKY_PIP", "x": 0.60, "y": 0.50, "z": 0.0},
        {"index": 19, "name": "PINKY_DIP", "x": 0.60, "y": 0.40, "z": 0.0},
        {"index": 20, "name": "PINKY_TIP", "x": 0.60, "y": pinky_tip_y, "z": 0.0},
    ]

    return [wrist] + thumb + index + middle + ring + pinky


def test_glossary_documentation_and_integrity():
    """Verify glossary contains required signs and documents limitation for Thank you."""
    assert "Okay" in GLOSSARY
    assert "Hello" in GLOSSARY
    assert "Yes" in GLOSSARY
    assert "No" in GLOSSARY
    assert "Thank you" in GLOSSARY

    # Verify Thank you is explicitly documented as requiring multi-modal face context
    thank_you_entry = GLOSSARY["Thank you"]
    assert "Requires Dataset" in thank_you_entry["status"] or "Not Implemented" in thank_you_entry["status"]
    assert "facial" in thank_you_entry["reliability"].lower() or "face" in thank_you_entry["description"].lower()

    # Verify Okay, Hello, Yes, No are implemented
    assert GLOSSARY["Okay"]["status"] == "Implemented"
    assert GLOSSARY["Hello"]["status"] == "Implemented"
    assert GLOSSARY["Yes"]["status"] == "Implemented"
    assert GLOSSARY["No"]["status"] == "Implemented"


def test_recognize_okay_gesture():
    """Verify Okay gesture recognition (Thumb-Index pinch, 3 fingers extended)."""
    recognizer = GestureRecognizer(confidence_threshold=0.75)

    # Thumb tip and Index tip touching at (0.45, 0.44)
    landmarks = _build_landmarks(
        thumb_tip=(0.45, 0.44, 0.0),
        index_tip_x=0.45,
        index_tip_y=0.44,  # Pinch with thumb
        middle_tip_y=0.22,  # Extended
        ring_tip_y=0.24,    # Extended
        pinky_tip_y=0.28,   # Extended
    )

    result = recognizer.recognize(landmarks)
    assert result["gesture"] == "Okay"
    assert result["confidence"] >= 0.75


def test_recognize_hello_open_palm():
    """Verify Hello gesture recognition (All 5 fingers extended outward)."""
    recognizer = GestureRecognizer(confidence_threshold=0.75)

    # All 5 fingers extended; thumb spread away
    landmarks = _build_landmarks(
        thumb_tip=(0.28, 0.48, 0.0),  # Spread out wide
        index_tip_x=0.45,
        index_tip_y=0.20,  # Extended
        middle_tip_y=0.18,  # Extended
        ring_tip_y=0.21,    # Extended
        pinky_tip_y=0.25,   # Extended
    )

    result = recognizer.recognize(landmarks)
    assert result["gesture"] == "Hello"
    assert result["confidence"] >= 0.75


def test_recognize_yes_fist():
    """Verify Yes gesture recognition (Closed fist with all 4 fingers curled)."""
    recognizer = GestureRecognizer(confidence_threshold=0.75)

    # All 4 fingers curled down toward palm/wrist; thumb folded across
    landmarks = _build_landmarks(
        thumb_tip=(0.46, 0.60, 0.0),  # Folded across
        index_tip_x=0.45,
        index_tip_y=0.62,  # Curled
        middle_tip_y=0.61,  # Curled
        ring_tip_y=0.62,    # Curled
        pinky_tip_y=0.65,   # Curled
    )

    result = recognizer.recognize(landmarks)
    assert result["gesture"] == "Yes"
    assert result["confidence"] >= 0.75


def test_recognize_no_pinch():
    """Verify No gesture recognition (Thumb, Index, Middle tips gathered; Ring/Pinky curled)."""
    recognizer = GestureRecognizer(confidence_threshold=0.75)

    # Thumb, Index, and Middle gathered at (0.47, 0.45); Ring & Pinky curled
    landmarks = _build_landmarks(
        thumb_tip=(0.47, 0.45, 0.0),
        index_tip_x=0.46,
        index_tip_y=0.44,
        middle_tip_x=0.48,
        middle_tip_y=0.45,
        ring_tip_y=0.65,   # Curled
        pinky_tip_y=0.66,  # Curled
    )

    result = recognizer.recognize(landmarks)
    assert result["gesture"] == "No"
    assert result["confidence"] >= 0.75


def test_recognize_unknown_for_ambiguous_pose():
    """Verify that ambiguous or unidentified shapes return Unknown with confidence 0.0."""
    recognizer = GestureRecognizer(confidence_threshold=0.75)

    # Ambiguous shape: Index extended, Middle curled, Ring extended, Pinky curled
    landmarks = _build_landmarks(
        thumb_tip=(0.35, 0.60, 0.0),
        index_tip_y=0.22,  # Extended
        middle_tip_y=0.62,  # Curled
        ring_tip_y=0.22,    # Extended
        pinky_tip_y=0.65,   # Curled
    )

    result = recognizer.recognize(landmarks)
    assert result["gesture"] == "Unknown"
    assert result["confidence"] == 0.0


def test_recognize_invalid_landmarks():
    """Verify handling when landmark list is None or incomplete."""
    recognizer = GestureRecognizer(confidence_threshold=0.75)

    assert recognizer.recognize(None)["gesture"] == "Unknown"
    assert recognizer.recognize([])["gesture"] == "Unknown"
    assert recognizer.recognize([{"index": 0, "x": 0.5, "y": 0.5}])["gesture"] == "Unknown"


def test_temporal_stabilization_12_consecutive_frames():
    """Verify that a gesture is only stabilized after 12 consecutive stable frames."""
    stabilizer = TemporalStabilizer(required_consecutive_frames=12, cooldown_seconds=1.6)
    pred_okay = {"gesture": "Okay", "confidence": 0.88}

    # Feed 11 consecutive frames
    for i in range(1, 12):
        res = stabilizer.update(pred_okay, timestamp=float(i) * 0.05)
        assert res["is_stabilized"] is False
        assert res["gesture"] == "Unknown"
        assert res["candidate_gesture"] == "Okay"
        assert res["consecutive_frames"] == i
        assert f"stabilizing ({i}/12)" == res["status"]

    # 12th frame: Should confirm and stabilize!
    res_12 = stabilizer.update(pred_okay, timestamp=12 * 0.05)
    assert res_12["is_stabilized"] is True
    assert res_12["gesture"] == "Okay"
    assert res_12["is_new_event"] is True
    assert res_12["status"] == "confirmed"
    assert res_12["consecutive_frames"] == 12


def test_temporal_stabilization_interrupted_resets():
    """Verify that any interruption (Unknown or candidate switch) resets the 12-frame counter."""
    stabilizer = TemporalStabilizer(required_consecutive_frames=12, cooldown_seconds=1.6)
    pred_okay = {"gesture": "Okay", "confidence": 0.88}
    pred_unknown = {"gesture": "Unknown", "confidence": 0.0}

    # Feed 7 frames of Okay
    for i in range(1, 8):
        stabilizer.update(pred_okay, timestamp=float(i) * 0.05)

    # Interruption with Unknown
    res_interrupt = stabilizer.update(pred_unknown, timestamp=0.40)
    assert res_interrupt["is_stabilized"] is False
    assert res_interrupt["consecutive_frames"] == 0

    # Feed 11 frames of Okay again -> still not stabilized (only 11)
    for i in range(1, 12):
        res = stabilizer.update(pred_okay, timestamp=0.40 + float(i) * 0.05)
        assert res["is_stabilized"] is False

    # 12th frame -> now stabilized!
    res_final = stabilizer.update(pred_okay, timestamp=1.0)
    assert res_final["is_stabilized"] is True
    assert res_final["status"] == "confirmed"


def test_cooldown_1_point_6_seconds():
    """Verify that held gestures suppress duplicate events within 1.6s cooldown."""
    stabilizer = TemporalStabilizer(required_consecutive_frames=12, cooldown_seconds=1.6)
    pred_yes = {"gesture": "Yes", "confidence": 0.90}

    # Reach 12 consecutive frames at t = 1.0
    for i in range(12):
        res = stabilizer.update(pred_yes, timestamp=1.0 + (i * 0.03))

    assert res["is_stabilized"] is True
    assert res["is_new_event"] is True
    assert res["status"] == "confirmed"

    # Frame within 1.6s cooldown (e.g. t = 1.8; elapsed = 1.8 - 1.33 = 0.47s)
    res_in_cooldown = stabilizer.update(pred_yes, timestamp=1.8)
    assert res_in_cooldown["is_stabilized"] is True
    assert res_in_cooldown["is_new_event"] is False
    assert res_in_cooldown["status"] == "cooldown_active"
    assert res_in_cooldown["cooldown_remaining"] > 0.0

    # Frame after 1.6s cooldown has expired (e.g. t = 3.2; elapsed = 3.2 - 1.33 = 1.87s > 1.6s)
    res_after_cooldown = stabilizer.update(pred_yes, timestamp=3.2)
    assert res_after_cooldown["is_stabilized"] is True
    assert res_after_cooldown["is_new_event"] is True
    assert res_after_cooldown["status"] == "confirmed"


if __name__ == "__main__":
    test_glossary_documentation_and_integrity()
    print("test_glossary_documentation_and_integrity: PASS")
    test_recognize_okay_gesture()
    print("test_recognize_okay_gesture: PASS")
    test_recognize_hello_open_palm()
    print("test_recognize_hello_open_palm: PASS")
    test_recognize_yes_fist()
    print("test_recognize_yes_fist: PASS")
    test_recognize_no_pinch()
    print("test_recognize_no_pinch: PASS")
    test_recognize_unknown_for_ambiguous_pose()
    print("test_recognize_unknown_for_ambiguous_pose: PASS")
    test_recognize_invalid_landmarks()
    print("test_recognize_invalid_landmarks: PASS")
    test_temporal_stabilization_12_consecutive_frames()
    print("test_temporal_stabilization_12_consecutive_frames: PASS")
    test_temporal_stabilization_interrupted_resets()
    print("test_temporal_stabilization_interrupted_resets: PASS")
    test_cooldown_1_point_6_seconds()
    print("test_cooldown_1_point_6_seconds: PASS")
    print("\nAll gesture recognition & stabilization unit tests passed successfully!")
