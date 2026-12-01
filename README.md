# KOI SHIFT

## Play KOI SHIFT

Open [index.html](index.html) in a browser to play the five-chapter version. Use the arrows, WASD, or the on-screen D-pad to Shift. When FISH is ready, tap highlighted water or focus it and press Enter to drop bait. You can also store it in the pouch for later. Hover over, focus, or tap a board tile to see its name outside the grid.

## Spring and Summer experiment

Download and open [the standalone prototype](prototypes/spring-summer.html) in a browser. The Spring and Summer chapters run offline.

Use the arrow keys, WASD, or the on-screen direction pad to Shift. The pond wraps at its edges. Use Hint for the next move, Z to undo, or R to restart.

Complete FISH in Spring and tap a marked water tile to drop bait. On a keyboard, move the focus with the arrow keys and press Enter to drop it. For HIT in Summer, choose a tile that reaches the seal and press Space or Cast. Escape cancels a prepared spell or switches a focused board to tile navigation.

## Develop one chapter at a time

Open the five-chapter HTML and append one of the following query strings to its address. The chapter opens at its normal fresh starting state. Reopen the page or press R to replay it.

| Chapter | Query |
|---|---|
| Spring | `?stage=spring` |
| Summer | `?stage=summer` |
| Autumn | `?stage=autumn` |
| Winter | `?stage=winter` |
| Millennium | `?stage=millennium` |

The five-title-click developer menu is still available. The chapter configuration, mechanic hooks, hint tiers, and release switch are documented in [the V8 design document](docs/game-design.md).

## Project layout

| Path | Purpose |
|---|---|
| `index.html` | Generated, playable five-chapter game |
| `src/` | Game source, level definitions, sprites, and UI |
| `scripts/build.py` | Assembles the standalone HTML |
| `docs/` | [Game design](docs/game-design.md), [development guide](docs/development.md), and [design proposal](docs/design-proposal.md) |
| `prototypes/` | Standalone gameplay experiments |

## Edit the game modules

The standalone HTML is generated. Edit chapters, sprites, physics and the direction pad under `src/`, then run `python3 scripts/build.py`. The development-only `?stage=workshop` opens a 4×7 board to exercise the shared engine.

## Voxel Dragon Gates demo

Play [Lower Gate](prototypes/beyond-stone.html) and continue to Middle Gate after the leap, or [start at Middle Gate](prototypes/middle-gate.html). Both files work offline and include the developer replay for the active chapter.

Edit a chapter’s board, story, and replay sequence in `src/levels/voxel/`. The registry sets chapter order. Swimming, current direction and tier rotation live in `src/engine/voxel-pond.js`. The renderer, styles and replay panel live in `src/ui/voxel/`. Input, audio and the standalone page shell live in `src/beyond-stone/`.

Rebuild both entry points after changing shared code.

```sh
python3 scripts/build.py --beyond-stone
python3 scripts/build.py --middle-gate
```

## Earlier 3D Lower Gate prototype

Open [Lower Gate](prototypes/lower-gate.html) to try the voxel puzzle. Its level data, rules, and renderer are in `src/lower-gate/`. Run `python3 scripts/build.py --lower-gate` to rebuild the standalone prototype.
