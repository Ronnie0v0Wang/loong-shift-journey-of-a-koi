const middleGateStage = {
  key:'middle',
  title:'Middle Gate',
  chapter:"A reed leaf passes the koi twice. At the Middle Gate, the current curls back through a broken water mirror.",
  opening:'Find FIT in the amber stones to mend the broken waterway.',
  victory:'You crossed the Middle Gate! The current releases you into still water. Thunder rolls above the last gate.',
  currentHint:'Arrows show the exit direction of each current tile. Turn the tier with the koi aboard.',
  startsGrown:true,
  art:{
    grownKoi:1,
    shiftedKoi:2,
    waterMaterial:'mirror',
    props:[{type:'torrent',x:3,y:2,z:1,sizeMul:.86}]
  },
  size:5,
  start:{x:0,y:0,z:3},
  turningTier:1,
  launch:{x:2,y:2,z:0},
  gate:{x:4,y:2,z:0},
  leap:[1,0],
  fixedTiles:[
    [0,0,2,'water'], [0,0,3,'water'], [0,0,4,'water'],
    [1,1,3,'water',[0,-1]],
    [2,2,0,'launch'], [3,2,1,'water',[-1,0]], [4,2,0,'gate']
  ],
  word:'FIT',
  wordDirection:0,
  fitTile:[1,1,2,[-1,0]],
  story:{
    flatten:'From above, the banks meet at their edges. Find FIT to mend the gap in the mirror.',
    current:'The reed leaf can leave the eddy only where the arrow points. The koi must follow it.',
    find:'Step 1/5 · Turn the view (↺ ↻) until F, I, T sit side by side from left to right.',
    fit:'Step 2/5 · You forged a loong claw – the missing piece of the river. Tap the glowing dark socket (the gap) to plug it in.',
    placed:'Step 3/5 · Claw fitted, the river flows again. Now swim onto the raised blue water layer: tap a pool with a cyan glow.',
    wrongFace:'Turn the view back until F-I-T reads left to right.'
  },
  letters:[
    [0,3,1,'S'], [1,3,3,'F'], [2,3,2,'I'], [3,3,3,'T'], [4,3,1,'H']
  ]
};

middleGateStage.returnStage={
  ...middleGateStage,
  victory:'The repaired current carries you through the Middle Gate. The serpent stays behind as thunder rolls upstream.',
  opening:'The same reed leaf circles the same gap. This time, watch the ancestor in the mirror when you spell FIT.',
  story:{
    ...middleGateStage.story,
    reflection:'As your whiskers grow, the ancestor loses its claw and becomes a white serpent. The claw in your hand came from the mirror.'
  },
  art:{
    ...middleGateStage.art,
    reflection:{state:0,shiftedState:1,x:2,y:.035,z:4,width:2.86,length:.9}
  }
};
