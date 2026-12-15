"""Analyze extra camera clips with YOLO and add them to the static camera demo.

Usage: PYTHONPATH=backend:shared:scripts .venv/bin/python scripts/add_camera_clips.py NAME=path.mp4 ...
"""
import json
import shutil
import sys
from pathlib import Path

import torch

from app.api.video_stream import _get_detector
from build_camera_demo import OUTPUT, analyze_video
from optimize_camera_videos import create_poster, optimize_video


def main(pairs: list[str]) -> None:
    torch.set_num_threads(4)
    detector = _get_detector()
    if detector.model is None:
        raise RuntimeError("YOLO model could not be loaded")

    analysis_path = OUTPUT / "analysis.json"
    data = json.loads(analysis_path.read_text(encoding="utf-8"))
    for pair in pairs:
        name, source = pair.split("=", 1)
        target = OUTPUT / f"{name}.mp4"
        shutil.copyfile(source, target)
        optimize_video(target)
        create_poster(target)
        data["clips"][name] = analyze_video(target, detector)
        frames = data["clips"][name]["frames"]
        peak = max(f["stats"]["detected"] for f in frames)
        print(f"{name}: {len(frames)} analyzed frames, up to {peak} people", flush=True)

    analysis_path.write_text(json.dumps(data, separators=(",", ":"), sort_keys=True), encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1:])
