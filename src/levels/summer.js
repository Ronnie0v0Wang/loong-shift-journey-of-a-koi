const summerStage = {
  key: 'summer',
  next: 'autumn',
  initialBpmIndex: 1,
  mechanics: StageMechanics.oneSeatGate({ entrance: '0,1', from: '1,1', direction: 'U', snakeExit: [2, 1], pearlExit: [2, 2] }),
  hint: {
    clue: 'Look at what is sealed and what the jar contains.',
    nudge: 'The two drops are meant for two different pieces.'
  },
  season: 1,
  title: '02 · Summer',
  story: 'A sleeping dragon guards the gate’s only seat. The seal and a jar of gold ink bar the way. The jar holds one drop for your scales and one for the pale pearl.',
  stageGoldReward: 1,
  defaultDomain: 'word',
  defaultSelected: ['4'],
  hintSteps: [
    '1. Form S H I T F, tap the pouch to load HIT, then select the Dragon Gate and Gold Jar. SPACE casts HIT on selected tiles and their orthogonal neighbors.',
    '2. Use one drop on each piece. Select the Gold Paint Pool and press LEFT to dye the Koi. With the pool still selected, press RIGHT to move into (1,2), then UP to dye the Pearl.',
    '3. Select the Gold Koi, press RIGHT to reach (1,1), then UP. The dragon is carried out at the bottom, leaving a Snake and Dragon Pearl. The Koi takes the single seat without transforming.',
    '4. The gate is occupied, the Snake and Dragon Pearl are below. Tap the glowing Summer cell to enter Autumn.'
  ],
  board: {
    rows: 3, cols: 3,
    tiles: [
      [0, 1, {"entity": {"type": "gateDragon", "size": 3, "gold": 2, "dir": "D"}, "dome": "summer"}],
      [0, 2, {"entity": {"type": "pearl", "gold": false}}],
      [1, 0, {"entity": {"type": "koi", "size": 2, "gold": 0, "dir": "R"}}],
      [1, 1, {"entity": {"type": "jar", "drops": 2}}]
    ]
  },
  target: {
    rows: 3, cols: 3,
    tiles: [
      [0, 1, {"entity": {"type": "koi", "size": 2, "gold": 1, "dir": "U"}}],
      [0, 2, {"entity": {"type": "pearl", "gold": true}}],
      [2, 1, {"entity": {"type": "snake", "hat": true}}],
      [2, 2, {"entity": {"type": "dragonPearl"}}]
    ]
  }
};
