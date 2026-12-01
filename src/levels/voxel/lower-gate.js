const lowerGateStage = {
  key:'lower',
  title:'Lower Gate',
  opening:'The reed roots lie bare. Our ancestor leaped the stone and became the sky. The little koi needs FISH to climb the falls.',
  victory:'You crossed the Lower Gate! A reed leaf spins in the pool above.',
  story:{
    drop:'A gold minnow splashes into the pool. Swim over to it.',
    growth:'A golden scale drifts down—a blessing from above.',
    underside:'A tail lies beneath the stone.'
  },
  art:{
    grownKoi:1,
    props:[
      {type:'torrent',x:3,y:2,z:4,sizeMul:.82},
      {type:'stone',x:3,y:0,z:0,sizeMul:.67},
      {type:'reeds',x:0,y:.36,z:0,sizeMul:.78},
      {type:'reeds',x:0,y:.36,z:3,sizeMul:.62}
    ],
    underside:{type:'loongTail',x:2,y:-1.04,z:2,sizeMul:.94,depthBias:.3},
    growthProp:{type:'scale',variant:'gold',sizeMul:.58,depthBias:.7}
  },
  size: 5,
  start: { x:1, y:0, z:0 },
  launch: { x:2, y:2, z:4 },
  gate: { x:4, y:2, z:4 },
  leap: [1,0],
  turningTier: 1,
  fixedTiles: [
    [0,0,0,'water'], [1,0,0,'water'], [2,0,0,'water'],
    [0,0,1,'water'], [1,0,1,'water'], [2,0,1,'water'],
    [0,0,2,'water'], [1,0,2,'water'],
    [0,0,3,'water'], [1,0,3,'water'],
    [0,0,4,'water'],
    [2,1,2,'water'], [3,1,2,'water'], [3,1,1,'water'],
    [2,2,4,'launch'], [4,2,4,'gate']
  ],
  letters: [
    [0,3,1,'S'], [1,3,0,'H'], [2,3,2,'I'], [3,3,3,'F'], [4,3,4,'T']
  ]
};

lowerGateStage.returnStage={
  ...lowerGateStage,
  opening:'The falls roar just as before. Look beneath the pond, then see what changes when you feed.',
  victory:'The koi clears the Lower Gate again. Its new scales shine, but the tail below has grown dim.',
  story:{
    ...lowerGateStage.story,
    growth:'Your scales turn gold. Something beneath the pond goes still.',
    underside:'The tail below changes when the koi grows. Look before and after feeding.'
  }
};
