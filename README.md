# KOI SHIFT

A koi climbs three gates to become a Loong. Turn the voxel pond, read letters through the SHIFT shutter, and reshape the current.

[Start at the Lower Gate](index.html) or [play the Middle Gate directly](prototypes/middle-gate.html). The Upper Gate is specified in the design and is awaiting implementation.

## Controls

- Drag the scene to orbit. Drag a teal water block sideways, click the tier control, or use the bracket keys to turn the tier.
- Press SHIFT or tap the shutter to flatten the board. Turn the view to read a word, then tap or trace its letters.
- Tap water to swim or use the arrows, WASD, or the on-screen controls. From the takeoff tile, swim toward the gate to leap.

## Development

Run `python3 scripts/build.py` to rebuild the offline campaign. The `--middle-gate` option builds the independent Middle Gate entry, and `--check` checks the selected output.

- [Game design](docs/game-design.md)
- [Design proposal](docs/design-proposal.md)
- [Development guide](docs/development.md)
