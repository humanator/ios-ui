"""Compare corresponding macOS and desktop WebKit cells in a capture directory."""
import argparse
import csv
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

MODES = {"light": 240, "dark": 41}
OVERLAYS = ("dialog", "sheet", "menu")


def image(path, gray):
    with Image.open(path) as src:
        canvas = Image.new("RGBA", src.size, (gray, gray, gray, 255))
        return Image.alpha_composite(canvas, src.convert("RGBA")).convert("RGB")


def mask(a, b, threshold):
    r, g, b = ImageChops.difference(a, b).split()
    return ImageChops.lighter(ImageChops.lighter(r, g), b).point(
        lambda value: 255 if value > threshold else 0)


def compare(a, b, gray):
    bg = Image.new("RGB", a.size, (gray,) * 3)
    ma, mb = mask(a, bg, 6), mask(b, bg, 6)
    if not ma.getbbox() or not mb.getbbox():
        raise ValueError("Empty control capture")
    visible = ImageChops.lighter(ma, mb)
    changed = ImageChops.darker(mask(a, b, 12), visible)
    return changed, changed.histogram()[255] / visible.histogram()[255]


def pairs(folder, mode, gray, names):
    def read(kind, suffix=""):
        return image(folder / f"{mode}-{kind}{suffix}.png", gray)

    grids = [read(kind) for kind in ("native", "webkit")]
    if any(grid.size != (1440, 2240) for grid in grids):
        raise ValueError("Expected a 720 × 1120 grid at 2x")
    for i, name in enumerate(names):
        x, y = i % 3 * 480, i // 3 * 160
        yield name, [grid.crop((x, y, x + 480, y + 160)) for grid in grids]
    for name in OVERLAYS:
        yield name, [read(kind, "-" + name) for kind in ("native", "webkit")]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--strict", action="store_true", help="fail on any pixel outside tolerance")
    args = parser.parse_args()
    folder = args.folder
    names = json.loads((folder / "cases.json").read_text())
    if len(names) != 42 or len(set(names)) != 42:
        raise ValueError("Expected 42 distinct grid cases")
    rows = []
    for mode, gray in MODES.items():
        strips = []
        for name, originals in pairs(folder, mode, gray, names):
            w, h = map(max, zip(*(im.size for im in originals)))
            aligned = []
            for im in originals:
                canvas = Image.new("RGB", (w, h), (gray,) * 3)
                canvas.paste(im, ((w - im.width) // 2, (h - im.height) // 2))
                aligned.append(canvas)
            try:
                diff, ratio = compare(*aligned, gray)
            except ValueError as error:
                raise ValueError(f"{mode} {name}: {error}") from error
            rows.append((mode, name, diff.histogram()[255], round(ratio * 100, 3)))
            strip = Image.new("RGB", (3 * max(480, w), h + 44), "#20242b")
            draw = ImageDraw.Draw(strip)
            for i, (title, im) in enumerate(zip(("Native", "WebKit", "Difference"), [*aligned, diff])):
                x = i * max(480, w)
                draw.text((x + 12, 10), f"{title}   {name}" if i < 2 else f"{title}   {ratio:.1%}",
                          fill="white", font_size=20)
                strip.paste(im, (x, 44))
            strips.append(strip)
        for group, subset in [('controls', strips[:-3]), ('overlays', strips[-3:])]:
            report = Image.new("RGB", (max(s.width for s in subset), sum(s.height for s in subset)), "#20242b")
            y = 0
            for strip in subset:
                report.paste(strip, (0, y))
                y += strip.height
            report.save(folder / f"{mode}-{group}.png")
    with (folder / "differences.csv").open("w", newline="") as out:
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(["appearance", "case", "changed_pixels", "changed_visible_percent"])
        writer.writerows(rows)
    count = sum(row[2] > 0 for row in rows)
    print(f"{count} of {len(rows)} pairs have visible differences")
    return int(args.strict and count > 0)


if __name__ == "__main__":
    raise SystemExit(main())
