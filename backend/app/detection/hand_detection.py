"""Hand detection and 21-landmark extraction module for SignBridge.

Uses the MediaPipe Tasks HandLandmarker API and OpenCV to detect hands and
extract spatial keypoints from video/webcam frames.

IMPORTANT ARCHITECTURAL NOTE:
Detecting 21 hand landmarks measures geometric hand pose and keypoints ONLY.
Extracting landmarks DOES NOT automatically classify or recognize a sign language sign.
Sign recognition is handled downstream by temporal stabilization, feature extraction,
and gesture classification models.
"""

import os
import sys
import time
import urllib.request
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple

import cv2
import numpy as np
import mediapipe as mp
from mediapipe import Image, ImageFormat, tasks

HandLandmarker = tasks.vision.HandLandmarker
HandLandmarkerOptions = tasks.vision.HandLandmarkerOptions

# Standard 21 Hand Landmark Names (MediaPipe definition)
HAND_LANDMARK_NAMES: List[str] = [
    "WRIST",                 # 0
    "THUMB_CMC",             # 1
    "THUMB_MCP",             # 2
    "THUMB_IP",              # 3
    "THUMB_TIP",             # 4
    "INDEX_FINGER_MCP",      # 5
    "INDEX_FINGER_PIP",      # 6
    "INDEX_FINGER_DIP",      # 7
    "INDEX_FINGER_TIP",      # 8
    "MIDDLE_FINGER_MCP",     # 9
    "MIDDLE_FINGER_PIP",     # 10
    "MIDDLE_FINGER_DIP",     # 11
    "MIDDLE_FINGER_TIP",     # 12
    "RING_FINGER_MCP",       # 13
    "RING_FINGER_PIP",       # 14
    "RING_FINGER_DIP",       # 15
    "RING_FINGER_TIP",       # 16
    "PINKY_MCP",             # 17
    "PINKY_PIP",             # 18
    "PINKY_DIP",             # 19
    "PINKY_TIP",             # 20
]

# Landmark connection pairs for skeletal drawing
HAND_CONNECTIONS: List[Tuple[int, int]] = [
    # Thumb
    (0, 1), (1, 2), (2, 3), (3, 4),
    # Index finger
    (0, 5), (5, 6), (6, 7), (7, 8),
    # Middle finger
    (5, 9), (9, 10), (10, 11), (11, 12),
    # Ring finger
    (9, 13), (13, 14), (14, 15), (15, 16),
    # Pinky finger
    (13, 17), (17, 18), (18, 19), (19, 20),
    # Wrist base connection
    (0, 17)
]

OFFICIAL_MODEL_URL = (
    "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task"
)


class CameraError(Exception):
    """Raised when webcam fails to initialize, open, or capture frames."""
    pass


class HandDetector:
    """Detects hands in camera frames and extracts normalized & pixel coordinates for 21 landmarks."""

    def __init__(
        self,
        model_path: Optional[str] = None,
        num_hands: int = 2,
        min_hand_detection_confidence: float = 0.5,
        min_hand_presence_confidence: float = 0.5,
        min_tracking_confidence: float = 0.5,
    ):
        self.model_path = model_path
        self.num_hands = num_hands
        self.min_hand_detection_confidence = min_hand_detection_confidence
        self.min_hand_presence_confidence = min_hand_presence_confidence
        self.min_tracking_confidence = min_tracking_confidence

        self._landmarker: Optional[HandLandmarker] = None
        self.is_model_loaded: bool = False

    def _resolve_model_path(self) -> Path:
        """Locates or downloads the MediaPipe hand_landmarker.task model file."""
        if self.model_path and Path(self.model_path).is_file():
            return Path(self.model_path)

        # Look in default locations
        candidate_paths = [
            Path(__file__).parent.parent / "models" / "hand_landmarker.task",
            Path.cwd() / "app" / "models" / "hand_landmarker.task",
            Path.cwd() / "models" / "hand_landmarker.task",
            Path.cwd() / "hand_landmarker.task",
        ]

        for p in candidate_paths:
            if p.is_file():
                return p

        # If not found, download to app/models directory
        target_dir = Path(__file__).parent.parent / "models"
        target_dir.mkdir(parents=True, exist_ok=True)
        target_path = target_dir / "hand_landmarker.task"

        print(f"[HandDetector] Model file not found locally. Downloading from {OFFICIAL_MODEL_URL}...")
        try:
            req = urllib.request.Request(OFFICIAL_MODEL_URL, headers={"User-Agent": "SignBridge/1.0"})
            with urllib.request.urlopen(req, timeout=30) as response, open(target_path, "wb") as out_file:
                out_file.write(response.read())
            print(f"[HandDetector] Model successfully saved to {target_path}")
            return target_path
        except Exception as e:
            raise RuntimeError(
                f"Failed to automatically download hand_landmarker.task model: {e}. "
                f"Please manually download from {OFFICIAL_MODEL_URL} and place it at {target_path}"
            ) from e

    def load_model(self) -> None:
        """Initializes the MediaPipe Tasks HandLandmarker."""
        if self.is_model_loaded and self._landmarker is not None:
            return

        resolved_model = self._resolve_model_path()
        base_options = tasks.BaseOptions(model_asset_path=str(resolved_model))
        options = HandLandmarkerOptions(
            base_options=base_options,
            num_hands=self.num_hands,
            min_hand_detection_confidence=self.min_hand_detection_confidence,
            min_hand_presence_confidence=self.min_hand_presence_confidence,
            min_tracking_confidence=self.min_tracking_confidence,
        )

        self._landmarker = HandLandmarker.create_from_options(options)
        self.is_model_loaded = True

    def detect_from_frame(self, frame_bgr: Optional[np.ndarray]) -> Dict[str, Any]:
        """Detects hand landmarks from an OpenCV BGR video frame.

        Args:
            frame_bgr: A numpy uint8 array representing an image in BGR format.

        Returns:
            Dictionary containing:
                - 'detected' (bool): True if at least one hand was found.
                - 'hand_count' (int): Number of detected hands.
                - 'hands' (List[Dict]): List of extracted hand details with 21 landmarks each.
                - 'note' (str): Architectural clarification that landmark detection != sign recognition.
        """
        if not self.is_model_loaded or self._landmarker is None:
            self.load_model()

        # Handle missing or invalid frames
        if frame_bgr is None or not isinstance(frame_bgr, np.ndarray) or frame_bgr.size == 0:
            return {
                "detected": False,
                "hand_count": 0,
                "hands": [],
                "error": "Invalid or empty image frame provided.",
                "note": "Landmark detection only extracts geometric hand pose; sign recognition requires gesture classification."
            }

        height, width = frame_bgr.shape[:2]

        # Convert OpenCV BGR format to RGB for MediaPipe
        frame_rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        mp_image = Image(image_format=ImageFormat.SRGB, data=frame_rgb)

        # Run inference using MediaPipe HandLandmarker
        result = self._landmarker.detect(mp_image)

        # Check for missing hands
        if not result.hand_landmarks:
            return {
                "detected": False,
                "hand_count": 0,
                "hands": [],
                "message": "No hands detected in frame.",
                "note": "Landmark detection only extracts geometric hand pose; sign recognition requires gesture classification."
            }

        extracted_hands: List[Dict[str, Any]] = []

        for idx, landmarks in enumerate(result.hand_landmarks):
            # Determine handedness if available
            handedness_label = "Unknown"
            handedness_score = 0.0
            if result.handedness and idx < len(result.handedness):
                categories = result.handedness[idx]
                if categories:
                    handedness_label = categories[0].category_name or "Unknown"
                    handedness_score = float(categories[0].score)

            hand_landmarks_list: List[Dict[str, Any]] = []
            for lm_idx, lm in enumerate(landmarks):
                # Normalized coordinates [0.0, 1.0]
                norm_x = float(lm.x)
                norm_y = float(lm.y)
                norm_z = float(lm.z)

                # Pixel coordinates mapped to image dimensions
                px_x = int(round(norm_x * width))
                px_y = int(round(norm_y * height))

                lm_name = HAND_LANDMARK_NAMES[lm_idx] if lm_idx < len(HAND_LANDMARK_NAMES) else f"LANDMARK_{lm_idx}"

                hand_landmarks_list.append({
                    "index": lm_idx,
                    "name": lm_name,
                    "x": norm_x,
                    "y": norm_y,
                    "z": norm_z,
                    "pixel_x": px_x,
                    "pixel_y": px_y,
                })

            extracted_hands.append({
                "hand_index": idx,
                "handedness": handedness_label,
                "handedness_confidence": handedness_score,
                "landmark_count": len(hand_landmarks_list),
                "landmarks": hand_landmarks_list,
            })

        return {
            "detected": True,
            "hand_count": len(extracted_hands),
            "hands": extracted_hands,
            "note": "Landmark detection only extracts geometric hand pose; sign recognition requires gesture classification."
        }

    def process_frame(self, frame_bgr: Optional[np.ndarray]) -> Dict[str, Any]:
        """Alias for detect_from_frame for API compatibility."""
        return self.detect_from_frame(frame_bgr)

    def draw_landmarks(
        self,
        frame_bgr: np.ndarray,
        detection_result: Dict[str, Any],
        draw_connections: bool = True
    ) -> np.ndarray:
        """Renders hand landmarks and skeletal connections on an OpenCV frame.

        Args:
            frame_bgr: Video frame to annotate (in-place modification copy).
            detection_result: The dictionary returned by detect_from_frame().
            draw_connections: Whether to draw lines connecting landmark joints.

        Returns:
            Annotated BGR frame.
        """
        annotated = frame_bgr.copy()

        if not detection_result.get("detected", False):
            return annotated

        for hand in detection_result.get("hands", []):
            landmarks = hand.get("landmarks", [])
            px_coords = {lm["index"]: (lm["pixel_x"], lm["pixel_y"]) for lm in landmarks}

            # Draw bone connections
            if draw_connections:
                for start_idx, end_idx in HAND_CONNECTIONS:
                    if start_idx in px_coords and end_idx in px_coords:
                        pt1 = px_coords[start_idx]
                        pt2 = px_coords[end_idx]
                        cv2.line(annotated, pt1, pt2, (0, 255, 128), 2, cv2.LINE_AA)

            # Draw landmark joint circles
            for lm in landmarks:
                pt = (lm["pixel_x"], lm["pixel_y"])
                # Highlight wrist and fingertips with a distinct color
                if lm["index"] in [0, 4, 8, 12, 16, 20]:
                    cv2.circle(annotated, pt, 5, (0, 0, 255), -1, cv2.LINE_AA)
                else:
                    cv2.circle(annotated, pt, 4, (255, 200, 0), -1, cv2.LINE_AA)

            # Draw handedness label at the wrist position
            if 0 in px_coords:
                wrist_pt = px_coords[0]
                label_text = f"{hand.get('handedness', 'Hand')} ({hand.get('handedness_confidence', 0):.2f})"
                cv2.putText(
                    annotated,
                    label_text,
                    (wrist_pt[0] - 20, wrist_pt[1] + 25),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.55,
                    (255, 255, 255),
                    1,
                    cv2.LINE_AA
                )

        return annotated

    def run_webcam_stream(
        self,
        camera_index: int = 0,
        window_title: str = "SignBridge - Hand Landmark Detection"
    ) -> None:
        """Captures live webcam feed, extracts 21 hand landmarks, and displays annotated video.

        Args:
            camera_index: OpenCV camera device index (default: 0).
            window_title: Title for the OpenCV display window.

        Raises:
            CameraError: If the webcam cannot be opened or accessed.
        """
        self.load_model()

        print(f"[HandDetector] Attempting to open webcam at index {camera_index}...")
        cap = cv2.VideoCapture(camera_index)

        if not cap.isOpened():
            raise CameraError(
                f"Failed to open camera device index {camera_index}. "
                "Please ensure your webcam is connected, not in use by another application, "
                "and camera permissions are granted on Windows."
            )

        print("[HandDetector] Webcam connected successfully.")
        print("[HandDetector] Press 'q' or 'ESC' in the video window to quit.")

        prev_time = time.time()
        try:
            while True:
                ret, frame = cap.read()
                if not ret or frame is None:
                    print("[HandDetector] Warning: Failed to read frame from camera. Skipping frame...")
                    time.sleep(0.05)
                    continue

                # Flip horizontally for a natural selfie-mirror view
                frame = cv2.flip(frame, 1)

                # Detect 21 landmarks
                detection = self.detect_from_frame(frame)

                # Draw skeleton and landmarks on the frame
                annotated_frame = self.draw_landmarks(frame, detection)

                # Calculate and overlay FPS
                curr_time = time.time()
                fps = 1.0 / (curr_time - prev_time) if (curr_time - prev_time) > 0 else 0
                prev_time = curr_time

                status_text = f"Hands: {detection['hand_count']} | FPS: {fps:.1f}"
                cv2.putText(
                    annotated_frame,
                    status_text,
                    (15, 30),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (0, 255, 0) if detection["detected"] else (0, 0, 255),
                    2,
                    cv2.LINE_AA
                )

                note_text = "Detection: 21 Landmarks (Pose only - Not sign classification)"
                cv2.putText(
                    annotated_frame,
                    note_text,
                    (15, 60),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.45,
                    (200, 200, 200),
                    1,
                    cv2.LINE_AA
                )

                cv2.imshow(window_title, annotated_frame)

                # Exit on 'q' or ESC (key code 27)
                key = cv2.waitKey(1) & 0xFF
                if key == ord('q') or key == 27:
                    print("[HandDetector] Quitting webcam stream.")
                    break

        except KeyboardInterrupt:
            print("\n[HandDetector] Stream interrupted by user.")
        finally:
            cap.release()
            cv2.destroyAllWindows()

    def close(self) -> None:
        """Closes the underlying landmarker resources."""
        if self._landmarker is not None:
            self._landmarker.close()
            self._landmarker = None
            self.is_model_loaded = False


# Quick CLI test entrypoint
if __name__ == "__main__":
    print("=" * 60)
    print("SignBridge — Hand Landmark Detection Test")
    print("=" * 60)
    detector = HandDetector()
    try:
        detector.run_webcam_stream()
    except CameraError as err:
        print(f"\n[Camera Error]: {err}")
        print("\nTo test in a headless or camera-free environment, run:")
        print("  py -m tests.test_hand_detection")
    finally:
        detector.close()
