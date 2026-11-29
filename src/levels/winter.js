const winterStage = {
  key: 'winter',
  initialBpmIndex: 1,
  mechanics: StageMechanics.winterVortex({ landing: [0, 1], socket: [1, 1] }),
  isComplete: ({ winterSecretUnlocked }) => winterSecretUnlocked,
  view: { targetTitle: 'DRAGON LANDING', directionsByPond: true },
  hint: {
    clue: 'Look at the Dragon Landing. The sundial also has a place in this pond.',
    nudge: 'The ring stays put. Compare what the arrows do before and after the Sundial enters it.'
  },
  season: 3,
  title: '04 · Winter',
  story: 'The snake’s Dragon Pearl lies beside you. A jar holds one drop of ink, and a sealed sundial watches over the water.',
  stageGoldReward: 2,
  defaultDomain: 'board',
  defaultSelected: ['2,0'],
  hintSteps: [
    '1. Load HIT and select the sealed Sundial and Gold Jar; SPACE breaks the seal and releases one drop of Gold Ink.',
    '2. Select the Gold Ink Pool at (2,2) and press RIGHT to wrap and dye the Koi. Then select the Koi and press RIGHT to eat the Dragon Pearl and become a Golden Dragon. Tap ♪ until 132 BPM, then swim north to (0,1).',
    '3. With the Dragon at (0,1), ink spent and Sundial unsealed, the fixed ring opens at (1,1). Move the Sundial into it. If it is still at (0,2), move ↓ then ←.',
    '4. While the Sundial is docked, press ↓ to line up the needle with the ring’s bottom mark. Tap 1000Y when it opens.'
  ],
  board: {
    rows: 3, cols: 3,
    tiles: [
      [0, 2, {"entity": {"type": "sundial", "facing": "E"}, "dome": "winter"}],
      [1, 0, {"terrain": "rapid"}],
      [1, 2, {"terrain": "rapid"}],
      [2, 0, {"entity": {"type": "koi", "size": 2, "gold": 1, "dir": "R"}}],
      [2, 1, {"entity": {"type": "dragonPearl"}}],
      [2, 2, {"entity": {"type": "jar", "drops": 1}}]
    ]
  },
  target: {
    rows: 3, cols: 3,
    tiles: [
      [0, 1, {"entity": {"type": "koi", "size": 2, "gold": 2, "dir": "U", "dragon": true}}],
      [1, 0, {"terrain": "rapid"}],
      [1, 2, {"terrain": "rapid"}]
    ]
  }
};
