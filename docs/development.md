# KOI SHIFT Development Guide

| Location | Responsibility |
| --- | --- |
| `src/levels/voxel/` | Layouts, story, art configuration, return variants, and campaign order |
| `src/engine/voxel-pond.js` | Projection, swimming, routing, tier rotation, currents, and puzzle state |
| `src/ui/voxel/` | Renderer, styles, and asset gallery templates |
| `src/beyond-stone/` | Input, audio, chapter transitions, and campaign shell |
| `src/assets/voxel-characters.js` and `src/assets/voxel-props.js` | Shared procedural art |

## Build and play

Run `python3 scripts/build.py` to update the offline campaign in `index.html`. Use `python3 scripts/build.py --check` to verify it. Use one `debug` parameter to open a fresh board for any gate and journey.

| Gate | First journey | Return journey |
| --- | --- | --- |
| Lower Gate | `?debug=lower-1` | `?debug=lower-2` |
| Middle Gate | `?debug=middle-1` | `?debug=middle-2` |
| Upper Gate | `?debug=upper-1` | `?debug=upper-2` |

For example, open `index.html?debug=middle-2` in a browser. The debug selection overrides the saved journey for that session and leaves the saved campaign unlock intact. Build with `--release` to disable the URL parameter.

Register new chapters in `src/levels/voxel/registry.js`. Keep the puzzle layout in the base stage and use its `returnStage` for return-specific discoveries. Both Middle Gate variants require FIT. The ancestor's reflection appears on the return journey.

## Inspect assets independently

```sh
python3 scripts/build.py --assets characters
python3 scripts/build.py --assets props
```

The [character gallery](../prototypes/koi-sprites.html) shows four koi states and five Loong or serpent states. The [prop gallery](../prototypes/voxel-props.html) shows procedural scenery and objects. Both galleries share their drawing code with the game and can switch between orbit and 2D views.

Use `art.youngKoi`, `art.grownKoi`, `art.gate`, and `art.props` in a level definition to configure visuals. Tile definitions control collision and movement. For example, `art: { props: [{type:'pearl', variant:'jade', x:2, y:2, z:1}] }` places a jade pearl without adding a walkable tile.
