const winterStage = {
  key: 'winter',
  initialBpmIndex: 1,
  mechanics: StageMechanics.winterVortex({ landing: [0, 1], socket: [1, 1] }),
  isComplete: ({ winterSecretUnlocked }) => winterSecretUnlocked,
  view: { targetTitle: 'DRAGON LANDING' },
  hint: {
    clue: 'The Dragon Landing shows where the golden figure stood.',
    nudge: 'Free the Sundial, spend the Winter Ink, and bring the Golden Dragon to the marked landing.',
    phases: {
      move: {
        clue: 'The ring has room for one familiar shape.',
        nudge: 'Select the unsealed Sundial and use the arrows to move it to the ring.'
      },
      aim: {
        clue: 'One notch breaks the pattern around the ring.',
        nudge: 'Select the docked Sundial. Use the arrows to line its needle up with the notch.'
      },
      open: {
        clue: 'The needle has opened a passage through time.',
        nudge: 'The opened passage appears among the world controls.'
      }
    }
  },
  season: 3,
  title: '04 · Winter',
  story: 'The snake’s Dragon Pearl lies beside you. A jar holds one drop of ink, and a sealed sundial watches over the water.',
  stageGoldReward: 2,
  defaultDomain: 'board',
  defaultSelected: ['2,0'],
  hintSteps: [
    '1. Select the last letter T and press LEFT to spell S H I T F. Load HIT into the pouch. Select (1,2) and Cast to break the adjacent Sundial seal and Ink Jar.',
    '2. Select the Gold Ink Pool at (2,2) and press RIGHT to wrap and dye the Koi. Select the Koi at (2,0), press RIGHT to eat the Dragon Pearl, then UP twice through the center to reach (0,1). If you take a route through rapids, first raise ♪ to 132 BPM.',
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
