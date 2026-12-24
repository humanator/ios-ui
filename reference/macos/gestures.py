"""Compare observed outcomes separately from the visual response to a press."""
import argparse
import csv
import json
from pathlib import Path

from compare import MODES, OVERLAYS, image, mask

HERE = Path(__file__).parent
# AppKit sends no action when the value is unchanged. WebKit exposes the final value.
UNCHANGED = {"checkedDisabled": "true", "switchDisabled": "true",
             "sliderDisabled": "40", "minimum": "0", "stepperDisabled": "2"}
PASSIVE = {"label", "separator", "list", "swipe", "badge", "card"}


def outcome(name, actions, native):
    if not actions:
        if native and name in UNCHANGED:
            return UNCHANGED[name]
        return "no action"
    if native and name == "dialog":
        return {"1000": "activate", "1001": "cancel"}.get(actions[-1], actions[-1])
    if native and name == "slider":
        return f"{float(actions[-1]) * 100:g}"
    if name == "ticks":
        return f"{float(actions[-1]):g}"
    return actions[-1]


def response(folder, mode, name, platform):
    def read(phase):
        return image(folder / f"{mode}-{platform}-{name}-{phase}.png", MODES[mode])

    def delta(a, b):
        if a.size != b.size:
            raise ValueError(f"Inconsistent {name} sample size")
        return mask(a, b, 12).histogram()[255]

    rest = read("rest")
    held = delta(rest, read("held"))
    if name == "tabs":
        return held, ""
    return held, delta(read("release"), read("end"))


def report(folder):
    names = [row["name"] for row in json.loads((HERE / "gestures.json").read_text())] + list(OVERLAYS)
    baseline = list(csv.DictReader((HERE / "initial-comparison.csv").open()))
    if names != [r["case"] for r in baseline if r["appearance"] == "light"]:
        raise ValueError("Gesture coverage differs from the native reference grid")
    rows = []
    for mode in MODES:
        native, web = [json.loads((folder / f"{mode}-{p}.json").read_text()) for p in ("native", "webkit")]
        for name in names:
            a = outcome(name, native[name], True)
            b = outcome(name, web[name], False)
            status = "match" if a == b else "different"
            if a == b == "no action":
                status = "passive" if name in PASSIVE else "match" if name == "disabled" else "unverified"
            if name == "destructive" and a == "no action" and native["destructiveAppKit"] == web[name] == ["activate"]:
                status = "AppKit only"
            metrics = [""] * 4
            if name not in OVERLAYS:
                metrics = [v for p in ("native", "webkit") for v in response(folder, mode, name, p)]
            rows.append([mode, name, a, b, status, *metrics])
    with (folder / "interactions.csv").open("w", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(["appearance", "case", "native", "webkit", "outcome",
                         "native_press_pixels", "native_settling_pixels",
                         "webkit_press_pixels", "webkit_settling_pixels"])
        writer.writerows(rows)
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path)
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    rows = report(args.folder)
    differences = [row for row in rows if row[4] not in ("match", "passive")]
    for row in differences:
        print(*row[:5])
    print(f"{len(differences)} of {len(rows)} outcomes require review")
    if args.strict and differences:
        raise SystemExit(1)
