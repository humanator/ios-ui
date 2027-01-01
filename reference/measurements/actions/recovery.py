"""Measure trigger recovery against its settled label after an outside tap."""
import json
import subprocess
import sys
from PIL import Image, ImageChops

def recovery(path, groups, native):
    times = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
        'frame=best_effort_timestamp_time', '-of', 'json', path
    ]))['frames']
    stamps = [round(float(frame['best_effort_timestamp_time']) * 1000) for frame in times]
    for group, x, y in [(1, 36, 194), (3, 300, 246)]:
        start = groups[group][0][0]
        top = y - 12 - (0 if native else 27)
        raw = subprocess.check_output([
            'ffmpeg', '-v', 'error', '-i', path, '-vf',
            f'crop=210:72:{x*3}:{top*3}:exact=1,settb=1/60,setpts=N',
            '-enc_time_base', '1:60', '-fps_mode', 'passthrough', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'
        ])
        size = 210 * 72
        assert len(raw) == len(stamps) * size
        frames = [(t-start, Image.frombytes('L',(210,72),raw[i*size:(i+1)*size]))
                  for i,t in enumerate(stamps) if start <= t <= start+850]
        target = frames[-1][1]
        errors = [(dt, sum(ImageChops.difference(im,target).histogram()[20:])) for dt,im in frames]
        yield [max((dt for dt, n in errors if n >= threshold), default=0) for threshold in (500, 100)]

if __name__ == '__main__':
    for path in sys.argv[1:]:
        with open(path.replace('.mp4','.json')) as data:
            print(path, *recovery(path, json.load(data), 'native' in path))
