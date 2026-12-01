"""Build the offline campaign and procedural asset galleries."""
from argparse import ArgumentParser
from pathlib import Path
import re

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SOURCE_ROOT = PROJECT_ROOT / "src"


def source(path):
    return (SOURCE_ROOT / path).read_text(encoding="utf-8").strip()


def build_game(release=False):
    registry = source("levels/voxel/registry.js")
    level_files = re.findall(r"// (levels/voxel/[a-z-]+\.js)", registry)
    modules = (
        "assets/sprites.js", "assets/voxel-characters.js", "assets/voxel-props.js",
        *level_files, "levels/voxel/registry.js", "engine/voxel-pond.js",
        "beyond-stone/audio.js", "ui/voxel/renderer.js", "beyond-stone/app.js",
    )
    javascript = "\n\n".join(f"// {path}\n{source(path)}" for path in modules)
    shell = source("beyond-stone/shell.html")
    if release:
        shell = shell.replace('data-debug-enabled="true"', 'data-debug-enabled="false"', 1)
    return (shell.replace("<!-- BEYOND_STONE_STYLES -->", f"<style>\n{source('ui/voxel/game.css')}\n</style>")
            .replace("<!-- BEYOND_STONE_SCRIPTS -->", f"<script>\n{javascript}\n</script>") + "\n")


def build_asset_gallery(collection):
    library = source(f"assets/voxel-{collection}.js")
    return source(f"ui/voxel/gallery/{collection}.html").replace("<!-- VOXEL_LIBRARY -->", library) + "\n"


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--assets", choices=("characters", "props"), help="Build an offline asset gallery.")
    parser.add_argument("--release", action="store_true", help="Disable the developer URL parameter in the campaign.")
    parser.add_argument("--check", action="store_true", help="Check that the output matches its sources.")
    args = parser.parse_args()
    if args.assets:
        name = "koi-sprites.html" if args.assets == "characters" else "voxel-props.html"
        default_output = PROJECT_ROOT / "prototypes" / name
        html = build_asset_gallery(args.assets)
    else:
        default_output = PROJECT_ROOT / "index.html"
        html = build_game(args.release)

    output = args.output or default_output
    if args.check:
        if not output.exists() or output.read_text(encoding="utf-8") != html:
            parser.exit(1, f"{output} is out of date. Build it before testing.\n")
    else:
        output.write_text(html, encoding="utf-8")
