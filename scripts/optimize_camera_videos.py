"""Optimize static camera clips for quick playback on Vercel/CDN hosting."""
from __future__ import annotations

from pathlib import Path
import tempfile

import av
import cv2


PROJECT_ROOT = Path(__file__).resolve().parents[1]
CAMERA_DEMO_DIR = PROJECT_ROOT / "frontend" / "public" / "camera-demo"
MAX_WIDTH = 960


def optimized_dimensions(width: int, height: int) -> tuple[int, int]:
    if width <= MAX_WIDTH:
        return width - width % 2, height - height % 2
    target_height = round(height * MAX_WIDTH / width)
    return MAX_WIDTH, target_height - target_height % 2


def optimize_video(source: Path) -> None:
    original_size = source.stat().st_size
    with tempfile.NamedTemporaryFile(suffix=".mp4", dir=source.parent, delete=False) as handle:
        temporary_path = Path(handle.name)

    try:
        with av.open(str(source)) as input_container:
            input_stream = input_container.streams.video[0]
            width, height = optimized_dimensions(input_stream.width, input_stream.height)
            frame_rate = input_stream.average_rate or 24

            with av.open(str(temporary_path), "w", options={"movflags": "+faststart"}) as output_container:
                output_stream = output_container.add_stream("libx264", rate=frame_rate)
                output_stream.width = width
                output_stream.height = height
                output_stream.pix_fmt = "yuv420p"
                output_stream.options = {
                    "crf": "28",
                    "preset": "medium",
                    "profile": "main",
                }

                for frame in input_container.decode(input_stream):
                    resized_frame = frame.reformat(width=width, height=height, format="yuv420p")
                    for packet in output_stream.encode(resized_frame):
                        output_container.mux(packet)

                for packet in output_stream.encode():
                    output_container.mux(packet)

        temporary_path.replace(source)
    except Exception:
        temporary_path.unlink(missing_ok=True)
        raise

    optimized_size = source.stat().st_size
    print(
        f"{source.name}: {original_size / 1_048_576:.2f} MB -> "
        f"{optimized_size / 1_048_576:.2f} MB"
    )


def create_poster(video_path: Path) -> None:
    capture = cv2.VideoCapture(str(video_path))
    try:
        ok, frame = capture.read()
        if not ok:
            raise RuntimeError(f"Could not read the first frame of {video_path.name}")
        poster_path = video_path.with_suffix(".webp")
        if not cv2.imwrite(str(poster_path), frame, [cv2.IMWRITE_WEBP_QUALITY, 72]):
            raise RuntimeError(f"Could not create {poster_path.name}")
    finally:
        capture.release()


def main() -> None:
    videos = sorted(CAMERA_DEMO_DIR.glob("*.mp4"))
    if not videos:
        raise RuntimeError(f"No camera videos found in {CAMERA_DEMO_DIR}")

    for video in videos:
        optimize_video(video)
        create_poster(video)


if __name__ == "__main__":
    main()
