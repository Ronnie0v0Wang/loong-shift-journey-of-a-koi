const lowerGateStage = {
  key:'lower',
  title:'Lower Gate',
  opening:'At the first of three gates, the current throws the young koi back. It needs FISH for the leap.',
  victory:'You crossed the Lower Gate! The first waterfall falls quiet behind you. Two gates lie upstream.',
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
  ],
  solution:[
    ['Open the SHIFT shutter','shutter',true, state=>state.mode==='2D' && state.word==='SHIFT'],
    ['Turn the view clockwise','camera',1, state=>state.word==='TFISH'],
    ...[...'FISH'].map((letter,index)=>[
      `Select ${letter}`,'letter',letter,
      state=>index===3 ? state.placing : state.selection==='FISH'.slice(0,index+1)
    ]),
    ['Drop the minnow at (2, 1, 2)','drop',[2,2],state=>state.fish.length===1 && state.fish[0]==='2, 1, 2'],
    ['Swim forward one tile','swim',[0,1],state=>state.koi==='1, 0, 1'],
    ['Swim forward one tile','swim',[0,1],state=>state.koi==='1, 0, 2'],
    ['Swim up and eat the minnow','swim',[1,0],state=>state.koi==='2, 1, 2' && state.eaten===1],
    ['Close the SHIFT shutter','shutter',false,state=>state.mode==='3D' && !state.connected],
    ['Turn the middle tier clockwise','tier',1,state=>state.connected],
    ['Open the SHIFT shutter','shutter',true,state=>state.mode==='2D'],
    ['Swim onto the connected water tile','swim',[0,1],state=>state.koi==='2, 1, 3'],
    ['Swim up to the takeoff tile','swim',[0,1],state=>state.atLaunch],
    ['Swim toward the Lower Gate','swim',[1,0],state=>state.won]
  ]
};
