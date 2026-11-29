const autumnStage = {
  key: 'autumn',
  next: 'winter',
  initialBpmIndex: 1,
  mechanics: {},
  hint: {
    clue: 'The fall left the pearl in pieces. The stream keeps a different rhythm.',
    nudge: 'Think about what could join the fragments and what the music might change.'
  },
  season: 2,
  title: '03 · Autumn',
  story: 'The Dragon Pearl cracked in the fall. Its halves lie beyond the rapids. A snake watches from a seal, wearing a faded red hat just like yours.',
  stageGoldReward: 1,
  defaultDomain: 'word',
  defaultSelected: ['3'],
  hintSteps: [
    '1. [F] is pre-selected. Press LEFT to form S H F I T. Load FIT, select either split Pearl, then press SPACE to mend the Dragon Pearl.',
    '2. Form S H I T F, load HIT, select the sealed Snake at (2,2), and press SPACE to free him.',
    '3. Tap ♪ to raise tempo to 132 BPM. Swim the Koi across the Rapid Current to the upper-right tile (0,2), then tap Autumn to enter Winter.',
    '4. The Snake leaves the Dragon Pearl for you. The next stage begins with the pearl beside your Koi.'
  ],
  board: {
    rows: 3, cols: 3,
    tiles: [
      [0, 0, {"entity": {"type": "pearlL"}}],
      [0, 1, {"entity": {"type": "pearlR"}}],
      [1, 0, {"terrain": "rapid"}],
      [1, 1, {"terrain": "rapid"}],
      [1, 2, {"terrain": "rapid"}],
      [2, 0, {"entity": {"type": "koi", "size": 2, "gold": 1, "dir": "R"}}],
      [2, 2, {"entity": {"type": "snake", "hat": true}, "dome": "autumn"}]
    ]
  },
  target: {
    rows: 3, cols: 3,
    tiles: [
      [0, 0, {"entity": {"type": "dragonPearl"}}],
      [0, 2, {"entity": {"type": "koi", "size": 2, "gold": 1, "dir": "U"}}],
      [1, 0, {"terrain": "rapid"}],
      [1, 1, {"terrain": "rapid"}],
      [1, 2, {"terrain": "rapid"}],
      [2, 2, {"entity": {"type": "snake", "hat": true}}]
    ]
  }
};
