"""Compare iPhone 17 portrait screenshots with reviewed iOS 27.2 crops. Requires Pillow."""
import argparse
from pathlib import Path
from PIL import Image, ImageChops

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("captures", type=Path)
parser.add_argument("--refresh", action="store_true", help="replace baselines after visual review")
args = parser.parse_args()
baseline = Path(__file__).with_name("baselines")
# Points in full-screen captures. Keep browser chrome and variable status items out.
regions = {
    "native-city": ("native-city", (16, 514, 386, 566)),
    "native-tabs": ("native-tabs", (21, 791, 381, 853)),
    "safari-city": ("safari", (16, 493, 386, 545)),
    "safari-tabs": ("safari", (21, 693, 381, 755)),
}
failed = False
for mode in ("light", "dark"):
    for name, (source, rect) in regions.items():
        with Image.open(args.captures / f"{mode}-{source}.png") as screen:
            if screen.size != (1206, 2622):
                raise ValueError("Expected iPhone 17 portrait at 3x")
            crop = screen.crop(tuple(x * 3 for x in rect)).convert("RGB")
        path = baseline / f"{mode}-{name}.png"
        if args.refresh:
            baseline.mkdir(exist_ok=True)
            crop.save(path)
            continue
        with Image.open(path) as expected:
            diff = ImageChops.difference(crop, expected)
        mask = diff.convert("L").point(lambda x: 255 if x > 16 else 0)
        ratio = mask.histogram()[255] / (mask.width * mask.height)
        print(f"{path.stem}: {ratio:.2%} changed")
        if ratio > 0.005:
            failed = True
            diff.save(args.captures / f"{path.stem}-diff.png")
raise SystemExit(int(failed))
