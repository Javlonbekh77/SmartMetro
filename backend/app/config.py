"""Application configuration."""
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
BACKEND_ROOT = Path(__file__).resolve().parent.parent

# CV defaults
DEFAULT_MODEL = "yolo11n.pt"  # lightweight, fast
DEFAULT_CONFIDENCE = 0.15
DEFAULT_IOU = 0.25
DEFAULT_RESOLUTION = (640, 480)
DEFAULT_FPS_TARGET = 30

# Capacity (example only — NOT official Tashkent Metro)
DEFAULT_CARRIAGE_CAPACITY = 180

# Thresholds for crowd level
CROWD_LOW_THRESHOLD = 0.5       # < 50% = LOW
CROWD_MODERATE_THRESHOLD = 0.8  # < 80% = MODERATE, else HIGH

# Door approach
DOOR_NEAR_DISTANCE_PX = 80
DOOR_APPROACH_SPEED_MIN = 1.5  # px/frame
MOVEMENT_HISTORY_LENGTH = 30   # frames

# WebSocket
WS_BROADCAST_INTERVAL = 0.5  # seconds

# Database
SQLITE_PATH = BACKEND_ROOT / "metro_events.db"
