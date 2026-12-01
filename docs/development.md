# KOI SHIFT Development Guide

| Location | Responsibility |
| --- | --- |
| `src/levels/voxel/` | Layouts, story, art configuration, return variants, and campaign order |
| `src/engine/voxel-pond.js` | Projection, swimming, routing, tier rotation, currents, and puzzle state |
| `src/ui/voxel/` | Renderer, styles, and asset gallery templates |
| `src/beyond-stone/` | Input, audio, chapter transitions, and campaign shell |
| `src/assets/voxel-characters.js` and `src/assets/voxel-props.js` | Shared procedural art |

## Build and play

Run the default build to update the offline campaign in `index.html`. Use a stage key to build an independent entry. The return flag loads the return variant for that entry without granting the campaign unlock.

```sh
python3 scripts/build.py
python3 scripts/build.py --stage lower
python3 scripts/build.py --stage middle
python3 scripts/build.py --stage upper
python3 scripts/build.py --stage lower --return-journey
python3 scripts/build.py --stage middle --return-journey
python3 scripts/build.py --stage upper --return-journey
python3 scripts/build.py --check
```

[Lower Gate return](../prototypes/lower-gate-return.html) · [Middle Gate return](../prototypes/middle-gate-return.html) · [Upper Gate return](../prototypes/upper-gate-return.html)

Register new chapters in `src/levels/voxel/registry.js`. Keep the puzzle layout in the base stage and use its `returnStage` for the changes specific to the return. When testing Middle Gate, verify that both variants require FIT and that only the return shows the ancestor's reflection.

## Inspect assets independently

```sh
python3 scripts/build.py --assets characters
python3 scripts/build.py --assets props
```

The [character gallery](../prototypes/koi-sprites.html) shows four koi states and five Loong or serpent states. The [prop gallery](../prototypes/voxel-props.html) shows procedural scenery and objects. Both galleries share their drawing code with the game and can switch between orbit and 2D views.

Use `art.youngKoi`, `art.grownKoi`, `art.gate`, and `art.props` in a level definition to configure visuals. Tile definitions control collision and movement. For example, `art: { props: [{type:'pearl', variant:'jade', x:2, y:2, z:1}] }` places a jade pearl without adding a walkable tile.
