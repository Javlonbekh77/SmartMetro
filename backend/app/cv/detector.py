from dataclasses import dataclass
import logging
import time

import numpy as np
from ultralytics import YOLO


logger = logging.getLogger(__name__)


@dataclass
class Detection:
    bbox: tuple[float, float, float, float]
    confidence: float
    class_id: int
    center: tuple[float, float]


class PersonDetector:
    def __init__(self, model_path='yolo11n.pt', confidence=0.4, device='cpu'):
        self.confidence = confidence
        self.device = device
        self.model = None
        try:
            self.model = YOLO(model_path)
        except Exception as error:
            logger.warning('Could not load YOLO model %s: %s', model_path, error)

    def detect(self, frame: np.ndarray) -> tuple[list[Detection], float]:
        if self.model is None:
            return [], 0.0

        start = time.perf_counter()
        results = self.model.predict(
            frame, conf=self.confidence, device=self.device, verbose=False
        )
        inference_time_ms = (time.perf_counter() - start) * 1000

        detections = []
        for result in results:
            for box in result.boxes:
                class_id = int(box.cls.item())
                if class_id != 0:
                    continue
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                detections.append(
                    Detection(
                        bbox=(x1, y1, x2, y2),
                        confidence=float(box.conf.item()),
                        class_id=class_id,
                        center=((x1 + x2) / 2, (y1 + y2) / 2),
                    )
                )
        return detections, inference_time_ms
