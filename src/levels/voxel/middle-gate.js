const middleGateStage = {
  key:'middle',
  title:'Middle Gate',
  opening:'Above the falls, the river turns back on itself. Board the eddy and ride it to the far bank.',
  victory:'You crossed the Middle Gate! The current releases you into still water. Thunder rolls above the last gate.',
  currentHint:'Arrows show the exit direction of each current tile. Turn the tier with the koi aboard.',
  startsGrown:true,
  art:{ grownKoi:2 },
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
  letters:[]
};

/* 修复后的中门回程设计：
 * - 激流(torrent)位于水道末端/云阶水道(3,2,1)，代表奔涌向云阶的激流；断爪未嵌入断口前，断口(1,1,2)截断了前往(1,1,3)的衔接
 * - 只有真正能通向下一格的出口才显示箭头，去除无意义的冗余箭头
 * - 拼出 FIT 后拾取断爪，嵌入断口(1,1,2)修复水路；随后拧动水层对准(2,2,0)起跳格，沿激流与箭头游向云阶跃过中门
 */
middleGateStage.returnStage={
  ...middleGateStage,
  opening:'The river is cut at a dark socket. Spell FIT to forge a loong claw – the missing piece that mends the river – then ride the river to the Loong Gate.',
  victory:'The repaired current and torrent carry you to the ledge and through the Middle Gate.',
  currentHint:'An arrow is the only direction you can leave a pool. Plug the socket with the claw, then turn the water layer until its arrow points at the gold takeoff tile.',
  word:'FIT',
  wordDirection:0,
  fitTile:[1,1,2,[-1,0]],
  story:{
    find:'Step 1/5 · Turn the view (↺ ↻) until F, I, T sit side by side from left to right.',
    fit:'Step 2/5 · You forged a loong claw – the missing piece of the river. Tap the glowing dark socket (the gap) to plug it in.',
    placed:'Step 3/5 · Claw fitted, the river flows again. Now swim onto the raised blue water layer: tap a pool with a cyan glow.',
    wrongFace:'Turn the view back until F-I-T reads left to right.'
  },
  art:{
    grownKoi:1,
    shiftedKoi:2,
    waterMaterial:'mirror',
    reflection:{state:0,shiftedState:1,x:2,y:.035,z:4,width:2.86,length:.9},
    props:[
      {type:'torrent',x:3,y:2,z:1,sizeMul:.86}
    ]
  },
  start:{x:0,y:0,z:3},
  fixedTiles:[
    [0,0,2,'water'], [0,0,3,'water'], [0,0,4,'water'],
    [1,1,3,'water',[0,-1]],
    [2,2,0,'launch'], [3,2,1,'water',[-1,0]], [4,2,0,'gate']
  ],
  letters:[
    [0,3,1,'S'], [1,3,3,'F'], [2,3,2,'I'], [3,3,3,'T'], [4,3,1,'H']
  ]
};
