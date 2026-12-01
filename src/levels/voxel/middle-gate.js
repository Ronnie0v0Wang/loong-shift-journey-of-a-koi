const middleGateStage = {
  key:'middle',
  title:'Middle Gate',
  opening:'Above the falls, the river turns back on itself. Board the eddy and ride it to the far bank.',
  victory:'You crossed the Middle Gate! The current releases you into still water. Thunder rolls above the last gate.',
  currentHint:'The arrows show which way the current lets you leave. Turn the tier with the koi aboard.',
  startsGrown:true,
  size:5,
  start:{x:0,y:0,z:2},
  turningTier:1,
  launch:{x:2,y:2,z:0},
  gate:{x:4,y:2,z:0},
  leap:[1,0],
  fixedTiles:[
    [0,0,1,'water'], [0,0,2,'water'], [0,0,3,'water'], [0,0,4,'water'],
    [1,1,2,'water',[-1,0]], [1,1,3,'water',[0,-1]], [2,1,2,'water',[-1,0]],
    [2,2,0,'launch'], [3,2,1,'water'], [4,2,0,'gate']
  ],
  letters:[],
  solution:[
    ['Open the shutter to board the eddy','shutter',true,s=>s.mode==='2D'],
    ['Swim from the bank onto the current','swim',[1,0],s=>s.koi==='1, 1, 2'],
    ['Return to the cube','shutter',false,s=>s.mode==='3D'&&!s.connected],
    ['Turn the current with the koi aboard','tier',1,s=>s.koi==='2, 1, 1'&&s.connected],
    ['Flatten the newly aligned banks','shutter',true,s=>s.mode==='2D'],
    ['Follow the current north to the ledge','swim',[0,-1],s=>s.atLaunch],
    ['Swim east through the Middle Gate','swim',[1,0],s=>s.won]
  ]
};
