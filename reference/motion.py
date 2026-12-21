"""Measure visible activity in the tab bar using the recording's frame timestamps."""
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageChops
from compare import regions


def measure(path, source):
    _, (left, top, right, bottom) = regions[f"{source}-tabs"]
    width, height = right - left, bottom - top
    timestamps = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
        "frame=best_effort_timestamp_time", "-of", "json", path,
    ])
    frames = json.loads(timestamps)["frames"]
    # Downsample only the tab region. Preserve variable-rate frame ordering.
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", path, "-map", "0:v:0", "-vf",
        f"crop={width*3}:{height*3}:{left*3}:{top*3}:exact=1,scale={width}:{height},settb=1/60,setpts=N",
        "-enc_time_base", "1:60", "-fps_mode", "passthrough", "-pix_fmt", "gray", "-f", "rawvideo", "-",
    ])
    size = width * height
    if len(raw) != len(frames) * size:
        raise ValueError(f"{path}: frame count mismatch")
    samples = []
    previous = None
    for index, frame in enumerate(frames):
        current = Image.frombytes("L", (width, height), raw[index*size:(index+1)*size])
        if previous is not None:
            histogram = ImageChops.difference(previous, current).histogram()
            samples.append({
                "time_ms": round(float(frame["best_effort_timestamp_time"]) * 1000, 2),
                "changed_fraction": round(sum(histogram[17:]) / size, 5),
            })
        previous = current
    active = [s["time_ms"] for s in samples if s["changed_fraction"] > 0.005]
    if len(active) < 2:
        raise ValueError(f"{path}: insufficient tab movement")
    return {"visible_span_ms": round(active[-1] - active[0], 2), "samples": samples}


if __name__ == "__main__":
    directory = Path(sys.argv[1])
    for mode in ("light", "dark"):
        for source in ("native", "safari"):
            video = directory / f"{mode}-{source}.mp4"
            result = measure(video, source)
            video.with_suffix(".json").write_text(json.dumps(result, indent=2) + "\n")
            print(video.name, result["visible_span_ms"], "ms")
