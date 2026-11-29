const springStage = {
  key: 'spring',
  next: 'summer',
  initialBpmIndex: 0,
  mechanics: StageMechanics.shelteredLanding({ rockBed: '2,1', outlet: '2,2' }),
  hint: {
    clue: 'The pond tells you what the little koi needs.',
    nudge: 'Look for the same letters together in the word bar.'
  },
  season: 0,
  title: '01 · Spring',
  story: 'A dragon sleeps beyond the waterfall. The current sweeps the koi back, but a boulder could shelter a landing. The little koi needs FISH to grow.',
  stageGoldReward: 0,
  defaultDomain: 'word',
  defaultSelected: ['0', '1', '2', '3'],
  hintSteps: [
    '1. The first four letters are selected. Press → once to form F S H I T.',
    '2. The middle three letters are selected for you. Press → again to form F I S H T and highlight the water where you can drop bait.',
    '3. Tap the highlighted tile at (0,1) to drop bait, then swim onto it. Your Koi starts at Lv.1 and needs to reach Lv.2.',
    '4. Set the Boulder in its marked bed at (2,1). It shelters the landing at (2,2) from the current. Swim the Koi there. Pieces can wrap from one edge to the opposite side.',
    '5. Tap the glowing [🌸 SPR] cell at the top to enter Summer.'
  ],
  board: {
    rows: 3, cols: 3,
    tiles: [
      [0, 0, {"entity": {"type": "koi", "size": 1, "gold": 0, "dir": "R"}}],
      [0, 2, {"entity": {"type": "lotus"}}],
      [1, 1, {"entity": {"type": "boulder"}}]
    ]
  },
  target: {
    rows: 3, cols: 3,
    tiles: [
      [0, 2, {"entity": {"type": "lotus"}}],
      [2, 1, {"entity": {"type": "boulder"}}],
      [2, 2, {"entity": {"type": "koi", "size": 2, "gold": 0, "dir": "D"}}]
    ]
  }
};
