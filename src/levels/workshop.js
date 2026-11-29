// A development-only fixture for testing different board proportions and pieces.
const workshopStage = {
  key: 'workshop',
  initialBpmIndex: 2,
  mechanics: {},
  devOnly: true,
  hint: {
    clue: 'Try how different pieces react when you move them into each other.',
    nudge: 'The koi can eat a bait fish and grows strong enough to push a boulder.'
  },
  hintSteps: ['This is a mechanics workshop. Use Reset to restore its initial board.'],
  season: 0,
  title: 'Mechanics Workshop',
  story: 'Try moving, pushing and casting on a wider pond with a cutout.',
  defaultDomain: 'board',
  defaultSelected: ['1,0'],
  board: {
    rows: 4,
    cols: 7,
    tiles: [
      [0, 5, { terrain: 'rapid' }],
      [1, 0, { entity: { type: 'koi', size: 1, dir: 'R' } }],
      [1, 1, { entity: { type: 'bait' } }],
      [1, 2, { entity: { type: 'boulder' } }],
      [2, 4, { entity: { type: 'jar', drops: 2 } }],
      [3, 1, { entity: { type: 'lotus' } }],
      [3, 5, { terrain: 'void' }],
      [3, 6, { terrain: 'void' }]
    ]
  },
  target: null
};
