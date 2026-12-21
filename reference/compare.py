"""Compare iPhone 17 portrait screenshots with reviewed iOS 27.2 crops. Requires Pillow."""
import argparse
import sys
from pathlib import Path
from PIL import Image, ImageChops

baseline = Path(__file__).with_name("baselines")
# Points in full-screen captures. Keep browser chrome and variable status items out.
regions = {
    "native-city": ("native-city", (16, 514, 386, 566)),
    "native-tabs": ("native-tabs", (21, 791, 381, 853)),
    "safari-city": ("safari", (16, 493, 386, 545)),
    "safari-tabs": ("safari", (21, 693, 381, 755)),
}


def read_crops(directory):
    crops = {}
    for mode in ("light", "dark"):
        for name, (source, rect) in regions.items():
            path = directory / f"{mode}-{source}.png"
            with Image.open(path) as screen:
                if screen.size != (1206, 2622):
                    raise ValueError(f"{path} must be iPhone 17 portrait at 3x")
                crops[f"{mode}-{name}"] = screen.crop(tuple(x * 3 for x in rect)).convert("RGB")
    return crops


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path)
    parser.add_argument("--refresh", action="store_true", help="replace baselines after visual review")
    args = parser.parse_args()
    try:
        crops = read_crops(args.captures)
    except (OSError, ValueError) as error:
        print(f"Capture failure: {error}", file=sys.stderr)
        return 2

    failed = False
    for name, crop in crops.items():
        path = baseline / f"{name}.png"
        if args.refresh:
            baseline.mkdir(exist_ok=True)
            crop.save(path)
            continue
        crop.save(args.captures / f"{name}-crop.png")
        with Image.open(path) as expected:
            diff = ImageChops.difference(crop, expected.convert("RGB"))
        diff.save(args.captures / f"{name}-diff.png")
        mask = diff.convert("L").point(lambda x: 255 if x > 16 else 0)
        ratio = mask.histogram()[255] / (mask.width * mask.height)
        print(f"{name}: {ratio:.2%} changed")
        if ratio > 0.005:
            failed = True
    return int(failed)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError) as error:
        print(f"Comparison failure: {error}", file=sys.stderr)
        sys.exit(3)
