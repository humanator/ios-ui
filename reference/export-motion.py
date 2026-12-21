"""Export 17 tab crops at 50 ms intervals, aligned to first detected activity."""
import io
import json
from PIL import Image
import subprocess
import sys
from pathlib import Path

from compare import regions

directory = Path(sys.argv[1])
output = Path(__file__).resolve().parents[1] / 'demo/public/comparison'
output.mkdir(parents=True, exist_ok=True)
for mode in ('light', 'dark'):
    for source in ('native', 'safari'):
        video = directory / f'{mode}-{source}.mp4'
        samples = json.loads(video.with_suffix('.json').read_text())['samples']
        start = next(s['time_ms'] for s in samples if s['changed_fraction'] > 0.005)
        _, (x, y, right, bottom) = regions[f'{source}-tabs']
        filters = (
            f'crop={(right-x)*3}:{(bottom-y)*3}:{x*3}:{y*3}:exact=1,'
            f'setpts=PTS-{start/1000}/TB,tpad=stop_mode=clone:stop_duration=1,'
            'fps=20:start_time=0:round=up,scale=720:124,tile=1x17'
        )
        png = subprocess.check_output(['ffmpeg', '-v', 'error', '-y', '-i', video, '-vf', filters,
                        '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'])
        Image.open(io.BytesIO(png)).save(output / f'{video.stem}.webp', quality=94)
