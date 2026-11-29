const millenniumStage = {
  key: 'millennium',
  boardLabel: 'FOUR-SEASON ARRAY',
  seams: { row: 2, col: 2 },
  initialBpmIndex: 2,
  mechanics: StageMechanics.seasonArray({ gate: [2, 2] }),
  isComplete: ({ ascendedDragon }) => ascendedDragon,
  hint: {
    clue: 'The four corners are still marked by the seasons.',
    nudge: 'Look for a way to join what the seals kept apart.'
  },
  season: 4,
  title: '05 · Millennium (+1,000 Years)',
  story: 'A thousand years later, a new koi reaches the falls. The old snake watches. The four seasons have gathered around the very same gate.',
  stageGoldReward: 2,
  defaultDomain: 'board',
  defaultSelected: ['2,4'],
  hintSteps: [
    '1. Select [T] and press ← once to form S H I T F. Click the pouch to load HIT; the word resets to S H I F T. Marquee-select all 36 cells and press SPACE to cast HIT on the four Seasonal Spirit Domes.',
    '2. From the reset S H I F T, select [F] and press ← once to form S H F I T. Click the pouch to load FIT; the word resets to S H I F T. Select all 36 cells and press SPACE to cast FIT and stitch the four seasonal panels into one array.',
    '3. After stitching, select the single-seat Gate at (2,2). The dragon, snake, and new Koi are already waiting around it.',
    '4. Press LEFT or RIGHT while the Gate is selected. It unfolds into a three-seat row, ending the one-winner cycle and welcoming all three.'
  ],
  board: {
    rows: 6, cols: 6,
    tiles: [
      [0, 2, {"entity": {"type": "lotus"}}],
      [1, 1, {"dome": "spring"}],
      [1, 2, {"entity": {"type": "snake", "hat": true}}],
      [1, 4, {"dome": "summer"}],
      [2, 1, {"entity": {"type": "koi", "size": 4, "gold": 2, "dir": "R", "dragon": true}}],
      [2, 2, {"entity": {"type": "gate", "expanded": false}}],
      [3, 2, {"entity": {"type": "koi", "size": 1, "gold": 0, "dir": "U", "newcomer": true}}],
      [4, 1, {"dome": "autumn"}],
      [4, 4, {"dome": "winter"}]
    ]
  },
  target: null
};
