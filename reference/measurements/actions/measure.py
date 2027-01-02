"""Measure bursts of visible motion in an iPhone 17 Actions recording."""
import json
import subprocess
import sys
from PIL import Image, ImageChops

def measure(path):
    times = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
        'frame=best_effort_timestamp_time', '-of', 'json', path
    ]))['frames']
    raw = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', path, '-vf', 'scale=402:874,settb=1/60,setpts=N',
        '-enc_time_base', '1:60', '-fps_mode', 'passthrough', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'
    ])
    size = 402 * 874
    if len(raw) != len(times) * size:
        raise ValueError('Frame count mismatch')
    groups = []
    previous = None
    for i, frame in enumerate(times):
        t = round(float(frame['best_effort_timestamp_time']) * 1000)
        current = Image.frombytes('L', (402,874), raw[i*size:(i+1)*size]).crop((0,85,402,763))
        if previous is not None:
            changed = sum(ImageChops.difference(previous, current).histogram()[18:])
            if changed >= 140:
                if not groups or t - groups[-1][-1][0] > 350:
                    groups.append([])
                groups[-1].append([t, changed])
        previous = current
    return groups

if __name__ == '__main__':
    print(json.dumps(measure(sys.argv[1])))
