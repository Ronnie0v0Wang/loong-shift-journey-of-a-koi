"""Assemble ordered local game components into the standalone HTML release."""
from argparse import ArgumentParser
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SOURCE_ROOT = PROJECT_ROOT / "src"
OUTPUT = PROJECT_ROOT / "index.html"
SCRIPTS = (
    "build-config.js",
    "engine/config.js",
    "assets/sprites.js",
    "engine/board-layout.js",
    "engine/physics.js",
    "engine/grid.js",
    "engine/word-forge.js",
    "engine/chapter-mechanics.js",
    "levels/spring.js",
    "levels/summer.js",
    "levels/autumn.js",
    "levels/winter.js",
    "levels/millennium.js",
    "levels/workshop.js",
    "levels/registry.js",
    "audio.js",
    "ui/selection.js",
    "ui/direction-pad.js",
    "app.js",
    "boot.js",
)


def source(path):
    return (SOURCE_ROOT / path).read_text(encoding="utf-8").strip()


def build_prototype(name, scripts, stylesheet=None):
    javascript = "\n\n".join(f"// {path}\n{source(path)}" for path in ("assets/sprites.js", *scripts))
    marker = name.replace("-", "_").upper()
    return (source(f"{name}/shell.html")
            .replace(f"<!-- {marker}_STYLES -->", "<style>\n" + source(stylesheet or f"{name}/view.css") + "\n</style>")
            .replace(f"<!-- {marker}_SCRIPTS -->", f"<script>\n{javascript}\n</script>") + "\n")


def build(release):
    css = "\n\n".join(source(path) for path in ("ui/game.css", "ui/direction-pad.css"))
    scripts = "\n\n".join(f"// {path}\n{source(path)}" for path in SCRIPTS)
    if release:
        scripts = scripts.replace("const BUILD = Object.freeze({ developerMode: true });",
                                  "const BUILD = Object.freeze({ developerMode: false });", 1)
    return (source("shell.html")
            .replace("<!-- DIRECTION_CONTROLS -->", source("ui/direction-pad.html"))
            .replace("<!-- GAME_STYLES -->", f"<style>\n{css}\n</style>")
            .replace("<!-- GAME_SCRIPTS -->", f"<script>\n{scripts}\n</script>") + "\n")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    prototypes = parser.add_mutually_exclusive_group()
    prototypes.add_argument("--lower-gate", action="store_true", help="Build the 3D Lower Gate prototype.")
    prototypes.add_argument("--beyond-stone", action="store_true", help="Build the recovered Beyond the Stone prototype.")
    prototypes.add_argument("--legacy-seasons", action="store_true", help="Build the archived seasonal version.")
    prototypes.add_argument("--middle-gate", action="store_true", help="Build the voxel demo starting at the Middle Gate.")
    parser.add_argument("--release", action="store_true", help="Disable developer mode in the output.")
    parser.add_argument("--check", action="store_true", help="Fail if the output differs from the current sources.")
    args = parser.parse_args()
    if args.legacy_seasons:
        default_output = PROJECT_ROOT / "prototypes" / "legacy-seasons.html"
        html = build(args.release)
    elif args.lower_gate:
        default_output = PROJECT_ROOT / "prototypes" / "lower-gate.html"
        html = build_prototype("lower-gate", ("lower-gate/level.js", "lower-gate/engine.js", "lower-gate/view.js"))
    else:
        default_output = OUTPUT
        if args.beyond_stone:
            default_output = PROJECT_ROOT / "prototypes" / "beyond-stone.html"
        elif args.middle_gate:
            default_output = PROJECT_ROOT / "prototypes" / "middle-gate.html"
        html = build_prototype("beyond-stone", (
            "levels/voxel/lower-gate.js", "levels/voxel/middle-gate.js", "levels/voxel/registry.js", "engine/voxel-pond.js",
            "beyond-stone/audio.js", "ui/voxel/replay.js", "ui/voxel/renderer.js", "beyond-stone/app.js",
        ), "ui/voxel/game.css")
        if args.middle_gate:
            html = html.replace('<body data-stage="lower">', '<body data-stage="middle">', 1)
        if args.release:
            html = html.replace('<button id="replay-toggle"', '<button hidden id="replay-toggle"', 1)
    args.output = args.output or default_output
    if args.check:
        if not args.output.exists() or args.output.read_text(encoding="utf-8") != html:
            parser.exit(1, f"{args.output} is out of date. Build it before testing.\n")
    else:
        args.output.write_text(html, encoding="utf-8")
