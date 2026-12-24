"""Landmark stabilization and smoothing module.

Reduces high-frequency jitter and temporal noise across video frames
to ensure consistent gesture recognition.
"""

from typing import List, Dict, Any, Optional
from collections import deque
from app.recognition.gesture_recognition import TemporalStabilizer


class LandmarkStabilizer:
    """Stabilizes raw landmark coordinates over a temporal window."""

    def __init__(self, window_size: int = 5, smoothing_factor: float = 0.6):
        """
        Args:
            window_size: Number of consecutive frames to keep in buffer.
            smoothing_factor: Weight applied to recent frames (0.0 to 1.0).
        """
        self.window_size = window_size
        self.smoothing_factor = smoothing_factor
        self.history: deque = deque(maxlen=window_size)

    def update(self, raw_landmarks: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        """Applies temporal smoothing to incoming landmarks.

        Args:
            raw_landmarks: Coordinates extracted from the current frame.

        Returns:
            Smoothed landmark coordinates or None if input is invalid/absent.
        """
        if raw_landmarks is None:
            self.reset()
            return None

        self.history.append(raw_landmarks)
        # Smoothing logic will average landmark positions across the window
        return raw_landmarks

    def reset(self) -> None:
        """Clears the temporal window history (e.g. when tracking is lost)."""
        self.history.clear()
