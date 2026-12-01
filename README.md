# KOI SHIFT

A koi climbs three gates to become a Loong. Turn the voxel pond, read letters through the SHIFT shutter, and reshape the current.

[Start at the Lower Gate](index.html) and continue through all three gates. [Middle Gate](prototypes/middle-gate.html) and [Upper Gate](prototypes/upper-gate.html) also have independent entry points. Enter the Time Gate after the three-gate journey to unlock Look beneath.

## Controls

- Drag the scene to orbit. Drag a teal water block sideways, click the tier control, or use the bracket keys to turn the tier.
- Press SHIFT or tap the shutter to flatten the board. Turn the view to read a word, then tap or trace its letters.
- Tap water to swim or use the arrows, WASD, or the on-screen controls. From the takeoff tile, swim toward the gate to leap.

## Development

Run `python3 scripts/build.py` to rebuild the offline campaign. Use `--stage middle` or `--stage upper` for independent builds. Add `--return-journey` to preview a chapter on the return journey. Use `--check` to verify the selected output.

- [Game design](docs/game-design.md)
- [Design proposal](docs/design-proposal.md)
- [Development guide](docs/development.md)
