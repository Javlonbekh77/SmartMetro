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


HEAD_RATIO = 0.22

class PersonDetector:
    def __init__(self, model_path='yolo11n.pt', confidence=0.15, iou_nms=0.25,
                 device='cpu', imgsz=960):
        self.confidence = confidence
        self.iou_nms = iou_nms
        self.device = device
        self.imgsz = imgsz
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
            frame, conf=self.confidence, iou=self.iou_nms,
            device=self.device, verbose=False, max_det=100,
            imgsz=self.imgsz,
        )
        inference_time_ms = (time.perf_counter() - start) * 1000

        detections = []
        for result in results:
            for box in result.boxes:
                class_id = int(box.cls.item())
                if class_id != 0:
                    continue
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                bw = x2 - x1
                bh = y2 - y1
                head_h = max(bh * HEAD_RATIO, 16)
                head_w = min(bw, head_h * 1.2)
                cx = (x1 + x2) / 2
                hx1 = cx - head_w / 2
                hx2 = cx + head_w / 2
                hy1 = y1
                hy2 = y1 + head_h
                detections.append(
                    Detection(
                        bbox=(hx1, hy1, hx2, hy2),
                        confidence=float(box.conf.item()),
                        class_id=class_id,
                        center=(cx, (hy1 + hy2) / 2),
                    )
                )
        return detections, inference_time_ms
