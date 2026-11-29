from pathlib import Path
import sys

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.cv.detector import Detection, PersonDetector


@pytest.fixture(scope='module')
def detector():
    return PersonDetector()


def test_detection_dataclass():
    detection = Detection((10.0, 20.0, 30.0, 40.0), 0.9, 0, (20.0, 30.0))

    assert detection.bbox == (10.0, 20.0, 30.0, 40.0)
    assert detection.confidence == 0.9
    assert detection.class_id == 0
    assert detection.center == (20.0, 30.0)


def test_detector_init(detector):
    assert detector.model is not None
    assert detector.confidence == 0.4


def test_detect_empty_frame(detector):
    frame = np.zeros((480, 640, 3), dtype=np.uint8)

    detections, inference_time = detector.detect(frame)

    assert isinstance(detections, list)
    assert inference_time > 0
