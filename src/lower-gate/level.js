const LowerGateLevel = {
  size: 4,
  koi: [0, 0],
  water: [
    [0,0,0], [1,0,1], [2,0,1],
    [0,1,0], [1,1,1], [2,1,1], [3,1,1],
    [0,2,0], [2,2,0], [3,2,0],
    [0,3,0], [2,3,1]
  ],
  letters: [
    { glyph:'F', x:1, z:3, y:3 }, { glyph:'S', x:1, z:1, y:3 },
    { glyph:'I', x:2, z:1, y:2 }, { glyph:'H', x:2, z:3, y:2 },
    { glyph:'T', x:2, z:0, y:2 }
  ],
  rocks: [[1,1]],
  lotus: [[0,3], [2,3]],
  socket: [1,1],
  fish: [3,1],
  launch: [3,2],
  gate: [3,4,3],
  leapDirection: [0,1]
};
