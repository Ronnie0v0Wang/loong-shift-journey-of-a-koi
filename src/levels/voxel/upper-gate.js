const upperStage={
  key:'upper',title:'Upper Gate',upper:true,
  opening:'The last gate hangs sealed in the thunder. Something here is written in stone.',
  victory:'The Shift is complete; Heaven allows only one loong.',
  currentHint:'The current will not carry you there. Perhaps the river only needs turning.',
  startsGrown:true,sealed:true,
  words:[{w:'SHIFT',dir:2}],
  art:{grownKoi:2,
    props:[{type:'torrent',x:2,y:2,z:1,sizeMul:.86},{type:'pearl',variant:'gold',x:4,y:3.1,z:0,sizeMul:.95,hideFlat:true}],
    underside:{type:'loong',state:2,x:2,y:-1.04,z:2,sizeMul:.9,depthBias:.3},
    beam:{from:[2,-1,2],to:[4,2.65,0]}},
  size:5,start:{x:0,y:0,z:3},turningTier:1,
  launch:{x:2,y:2,z:0},gate:{x:4,y:2,z:0},leap:[1,0],
  fixedTiles:[[0,0,1,'water'],[0,0,2,'water'],[0,0,3,'water'],[0,0,4,'water'],[1,0,4,'water'],
    [2,1,2,'water',[1,0]],[1,1,1,'water',[-1,0]],[3,1,1,'water',[-1,0]],[3,1,3,'water',[1,0]],
    [2,2,1,'water',[0,-1]],[2,2,0,'launch'],[4,2,0,'gate']],
  letters:[[4,3,0,'S'],[3,3,3,'H'],[2,3,2,'I'],[1,3,4,'F'],[0,3,1,'T']]
};

upperStage.returnStage={
  ...upperStage,
  opening:'The gate is sealed again. Look beneath the cube before you choose how to cross.',
  words:[...upperStage.words,{w:'HIT',dir:1}]
};
