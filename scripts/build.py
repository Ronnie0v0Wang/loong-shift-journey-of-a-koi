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
    parser.add_argument("--output", type=Path, default=OUTPUT)
    parser.add_argument("--release", action="store_true", help="Disable developer mode in the output.")
    parser.add_argument("--check", action="store_true", help="Fail if the output differs from the current sources.")
    args = parser.parse_args()
    html = build(args.release)
    if args.check:
        if not args.output.exists() or args.output.read_text(encoding="utf-8") != html:
            parser.exit(1, f"{args.output} is out of date. Build it before testing.\n")
    else:
        args.output.write_text(html, encoding="utf-8")
