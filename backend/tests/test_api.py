"""Basic automated tests for SignBridge API endpoints and module architecture."""

import asyncio
from app.api.routes import health_check, get_supported_signs
from app.detection.detector import HandDetector
from app.stabilization.stabilizer import LandmarkStabilizer
from app.recognition.recognizer import GestureRecognizer
from app.translation.translator import DialectTranslator


def test_health_endpoint():
    res = asyncio.run(health_check())
    assert res["status"] == "ok"
    assert "modules" in res
    assert "ready" in res["modules"]["hand_detection"]
    assert res["modules"]["stabilization"] == "initialized"
    assert res["modules"]["gesture_recognition"] == "initialized"
    assert res["modules"]["translation"] == "initialized"


def test_signs_endpoint():
    res = asyncio.run(get_supported_signs())
    assert res["total"] > 0
    assert len(res["labels"]) == res["total"]
    assert "Hello" in res["labels"]
    assert len(res["dialects"]) >= 3


def test_signs_dialect_filter():
    res_asl = asyncio.run(get_supported_signs(dialect="ASL"))
    assert res_asl["total"] > 0
    for sign in res_asl["signs"]:
        assert "ASL" in sign["supported_dialects"]


def test_module_interfaces():
    # Verify module instantiation without fake mock results
    detector = HandDetector()
    assert not detector.is_model_loaded
    detector.load_model()
    assert detector.is_model_loaded
    none_res = detector.process_frame(None)
    assert not none_res["detected"]
    assert none_res["hand_count"] == 0

    stabilizer = LandmarkStabilizer(window_size=3)
    assert stabilizer.update(None) is None

    recognizer = GestureRecognizer()
    assert not recognizer.is_model_loaded
    recognizer.load_model()
    assert recognizer.predict([]) is None

    translator = DialectTranslator(default_source_dialect="ASL", default_target_dialect="ISL")
    res = translator.translate_sign("hello")
    assert res["sign_id"] == "hello"
    assert res["source_dialect"] == "ASL"
    assert res["target_dialect"] == "ISL"


def test_glossary_endpoint():
    from app.api.routes import get_glossary
    res = asyncio.run(get_glossary())
    assert "glossary" in res
    assert "Okay" in res["glossary"]
    assert "Hello" in res["glossary"]


def test_recognize_frame_endpoint():
    import base64
    import cv2
    import numpy as np
    from app.api.routes import recognize_frame, FrameRequest

    # Encode a 100x100 blank frame as JPEG
    blank = np.zeros((100, 100, 3), dtype=np.uint8)
    _, buffer = cv2.imencode(".jpg", blank)
    b64_str = "data:image/jpeg;base64," + base64.b64encode(buffer).decode("utf-8")

    req = FrameRequest(image=b64_str, timestamp=100.0)
    res = asyncio.run(recognize_frame(req))
    assert res["success"] is True
    assert res["detected"] is False
    assert res["stabilized"]["gesture"] == "Unknown"


if __name__ == "__main__":
    test_health_endpoint()
    test_signs_endpoint()
    test_signs_dialect_filter()
    test_module_interfaces()
    test_glossary_endpoint()
    test_recognize_frame_endpoint()
    print("All SignBridge backend tests passed successfully!")
