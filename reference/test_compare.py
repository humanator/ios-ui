import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image
import compare
import motion


class ComparisonTest(unittest.TestCase):
    def test_motion_span(self):
        with tempfile.TemporaryDirectory() as tmp:
            video = Path(tmp) / "test.mp4"
            # Three distinct frames at 5 fps give two transitions 200 ms apart.
            subprocess.run([
                "ffmpeg", "-v", "error", "-f", "lavfi", "-i",
                "color=black:s=1206x2622:r=5:d=0.6,negate=enable=eq(n\\,1)",
                "-c:v", "mpeg4", video,
            ], check=True)
            self.assertEqual(motion.measure(video, "native")["visible_span_ms"], 200)

    def test_capture_and_regression(self):
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)

            def check(code):
                result = subprocess.run([sys.executable, compare.__file__, tmp],
                                        capture_output=True, text=True)
                self.assertEqual(result.returncode, code, result.stdout + result.stderr)

            check(2)
            screens = {}
            for mode in ("light", "dark"):
                for name, (source, rect) in compare.regions.items():
                    path = directory / f"{mode}-{source}.png"
                    if path not in screens:
                        screens[path] = Image.new("RGB", (1206, 2622))
                    with Image.open(compare.baseline / f"{mode}-{name}.png") as crop:
                        screens[path].paste(crop, tuple(x * 3 for x in rect))
            for path, screen in screens.items():
                screen.save(path)
            check(0)
            self.assertEqual(len(list(directory.glob("*-crop.png"))), 8)
            path = directory / "dark-safari.png"
            screen = screens[path]
            box = tuple(x * 3 for x in compare.regions["safari-city"][1])
            screen.paste("magenta", box)
            screen.save(path)
            check(1)
            with Image.open(directory / "dark-safari-city-diff.png") as diff:
                self.assertIsNotNone(diff.getbbox())
            Image.new("RGB", (100, 100)).save(path)
            check(2)


if __name__ == "__main__":
    unittest.main()
