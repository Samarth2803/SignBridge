"""Standalone CLI runner for SignBridge Gesture Recognition & Temporal Stabilization.

Runs live webcam capture, extracts 21 hand landmarks, applies geometric gesture rules,
stabilizes predictions over 12 consecutive frames, and enforces a 1.6-second cooldown.

Usage:
    py gesture_recognition.py
"""

import sys
import time
from pathlib import Path
from typing import Optional

# Ensure backend root is on sys.path
backend_dir = Path(__file__).resolve().parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

import cv2
from app.detection.hand_detection import HandDetector, CameraError
from app.recognition.gesture_recognition import (
    GestureRecognizer,
    TemporalStabilizer,
    GLOSSARY,
)

__all__ = ["GestureRecognizer", "TemporalStabilizer", "GLOSSARY"]


def run_gesture_recognition_stream(camera_index: int = 0) -> None:
    """Runs real-time webcam stream with landmark detection and gesture stabilization."""
    print("=" * 68)
    print("SignBridge — Real-Time Gesture Recognition & Temporal Stabilization")
    print("=" * 68)
    print("Documented Glossary of Hand Shapes:")
    for key, item in GLOSSARY.items():
        print(f"  • {key:<10}: {item['description']} [{item['status']}]")
    print("=" * 68)
    print("Temporal Rules: 12 consecutive stable frames required | 1.6s cooldown")
    print("Confidence:     Geometric rule fit threshold >= 0.75")
    print("=" * 68)

    detector = HandDetector()
    detector.load_model()

    recognizer = GestureRecognizer(confidence_threshold=0.75)
    stabilizer = TemporalStabilizer(required_consecutive_frames=12, cooldown_seconds=1.6)

    print(f"[Stream] Opening webcam at index {camera_index}...")
    cap = cv2.VideoCapture(camera_index)
    if not cap.isOpened():
        raise CameraError(f"Failed to open camera device at index {camera_index}.")

    print("[Stream] Webcam opened successfully. Press 'q' or 'ESC' to exit.")

    prev_time = time.time()
    try:
        while True:
            ret, frame = cap.read()
            if not ret or frame is None:
                time.sleep(0.03)
                continue

            frame = cv2.flip(frame, 1)

            # 1. Detect 21 landmarks
            detection = detector.detect_from_frame(frame)

            # 2. Render landmarks on frame
            annotated = detector.draw_landmarks(frame, detection)

            raw_prediction = {"gesture": "Unknown", "confidence": 0.0}
            stabilized = {
                "gesture": "Unknown",
                "candidate_gesture": None,
                "confidence": 0.0,
                "is_stabilized": False,
                "status": "No hand detected"
            }

            if detection["detected"] and detection["hands"]:
                primary_hand = detection["hands"][0]
                landmarks = primary_hand["landmarks"]

                # 3. Geometric Rule Recognition
                raw_prediction = recognizer.recognize(landmarks)

                # 4. Temporal Stabilization & Cooldown
                stabilized = stabilizer.update(raw_prediction)

                if stabilized.get("is_new_event"):
                    print(
                        f"[EVENT CONFIRMED] Gesture: {stabilized['gesture']:<6} | "
                        f"Confidence: {stabilized['confidence']:.2f} | "
                        f"Time: {time.strftime('%H:%M:%S')}"
                    )

            # Calculate FPS
            curr_time = time.time()
            fps = 1.0 / (curr_time - prev_time) if (curr_time - prev_time) > 0 else 0
            prev_time = curr_time

            # Overlay information on video
            # Top Header: Current status and FPS
            cv2.putText(
                annotated,
                f"FPS: {fps:.1f} | Hands: {detection['hand_count']}",
                (15, 30),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2,
                cv2.LINE_AA
            )

            # Display Raw vs Stabilized Gesture
            raw_text = f"Raw: {raw_prediction['gesture']} ({raw_prediction['confidence']:.2f})"
            cv2.putText(
                annotated,
                raw_text,
                (15, 60),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (200, 200, 200),
                1,
                cv2.LINE_AA
            )

            # Stabilized state color coding
            if stabilized["is_stabilized"]:
                status_color = (0, 255, 0) if stabilized.get("status") == "confirmed" else (0, 200, 255)
            else:
                status_color = (0, 140, 255)

            stab_text = f"Stabilized: {stabilized['gesture']} [{stabilized.get('status', 'idle')}]"
            cv2.putText(
                annotated,
                stab_text,
                (15, 95),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.75,
                status_color,
                2,
                cv2.LINE_AA
            )

            # Visual Progress Bar for 12 Consecutive Frames
            frames_count = stabilized.get("consecutive_frames", 0)
            bar_width = int((frames_count / 12.0) * 180)
            cv2.rectangle(annotated, (15, 110), (195, 122), (60, 60, 60), -1)
            if bar_width > 0:
                cv2.rectangle(annotated, (15, 110), (15 + bar_width, 122), status_color, -1)
            cv2.rectangle(annotated, (15, 110), (195, 122), (200, 200, 200), 1)

            cv2.imshow("SignBridge - Gesture Recognition", annotated)

            key = cv2.waitKey(1) & 0xFF
            if key == ord('q') or key == 27:
                print("\n[Stream] Exiting gesture recognition.")
                break

    except KeyboardInterrupt:
        print("\n[Stream] Interrupted by user.")
    finally:
        cap.release()
        cv2.destroyAllWindows()
        detector.close()


if __name__ == "__main__":
    try:
        run_gesture_recognition_stream()
    except CameraError as e:
        print(f"\n[Camera Error]: {e}")
        print("\nTo test without a webcam, run the automated test suite:")
        print("    py -m tests.test_gesture_recognition")
