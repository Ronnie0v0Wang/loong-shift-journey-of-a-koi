(() => {
  let stageIndex=voxelStages.findIndex(stage=>stage.key===document.body.dataset.stage);
  let game=createVoxelPond(voxelStages[stageIndex]);
  const canvas=document.getElementById('scene'),ctx=canvas.getContext('2d');
  const message=document.getElementById('message'), shutter=document.getElementById('shutter');
  message.textContent=game.level.opening;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const sprites={};
  for(const [name,piece] of Object.entries({
    koi:{type:'koi',size:2}, grown:{type:'koi',size:3},
    goldFish:{type:'bait'}, gate:{type:'gate'}
  })) {
    let svg=SpriteCatalog.render(piece).replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
    if(name==='goldFish') {
      const colors={'#0284c7':'#cc872c','#7dd3fc':'#ffc84e','#bae6fd':'#ffe7a3','#e0f2fe':'#fff4cf','#38bdf8':'#f3a840'};
      svg=svg.replace(/#[0-9a-f]{6}/g,color=>colors[color]??color);
    }
    const image=new Image();
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    sprites[name]=image;
  }
  let w,h,yaw=0,pitch=.43,direction=0,blend=0,held=false,locked=false,drag=null;
  let orbitYaw=0,orbitPitch=pitch;
  let liveSession=null,gateReady=false;
  const carriedFish=sprites.goldFish.cloneNode();
  carriedFish.id='carried-fish';
  carriedFish.alt='';
  carriedFish.hidden=true;
  document.body.append(carriedFish);
  let pointer=null;
  function followPointer(event) {
    pointer={x:event.clientX,y:event.clientY};
    carriedFish.style.transform=`translate(${pointer.x+6}px,${pointer.y-24}px)`;
  }
  window.addEventListener('pointermove',followPointer,{passive:true});
  window.addEventListener('pointerdown',followPointer,{capture:true,passive:true});
  const playSound=createPondAudio(document.getElementById('sound'));
  function cue(event,note,delay) {
    if(!liveSession) playSound(event,note,delay);
  }
  let previousFlat=false,flash=-1000,jumpAt=-1000,targets=[],blockFaces=[];
  let swimMotion=null,routeTimer=null,pending=null,selection=[],sliceMotion=null;
  const quarter=Math.PI/2;
  let tier=game.level.turningTier;
  const letterLayer=document.getElementById('letters');
  const letterButtons=new Map();
  function loadLetters() {
    letterLayer.replaceChildren();
    letterButtons.clear();
    for(const [,,,glyph] of game.level.letters) {
      const button=document.createElement('button');
      button.type='button';
      button.textContent=glyph;
      button.addEventListener('click',()=>selectLetter(glyph));
      letterButtons.set(glyph,button);
    }
  }
  loadLetters();
  let stroke=null;
  let suppressStrokeClick=false;
  function clearStroke() {
    stroke=null;
    for(const button of letterButtons.values()) button.classList.remove('traced');
  }
  letterLayer.addEventListener('pointerdown',event=>{
    if(event.button!==0||!flat()||pending||game.state.won||stroke) return;
    const button=event.target.closest('button');
    if(!button) return;
    suppressStrokeClick=false;
    button.setPointerCapture(event.pointerId);
    button.classList.add('traced');
    stroke={id:event.pointerId,x:event.clientX,y:event.clientY,letters:[button.textContent]};
  });
  function traceStroke(event) {
    if(stroke?.id!==event.pointerId) return;
    const dx=event.clientX-stroke.x,dy=event.clientY-stroke.y;
    const samples=Math.ceil(Math.hypot(dx,dy)/8);
    for(let i=1;i<=samples;i++) {
      const hit=document.elementFromPoint(stroke.x+dx*i/samples,stroke.y+dy*i/samples);
      if(hit?.parentNode===letterLayer && hit.textContent!==stroke.letters.at(-1)) {
        stroke.letters.push(hit.textContent);
        hit.classList.add('traced');
      }
    }
    stroke.x=event.clientX;
    stroke.y=event.clientY;
  }
  letterLayer.addEventListener('pointermove',traceStroke);
  letterLayer.addEventListener('pointerup',event=>{
    if(stroke?.id!==event.pointerId) return;
    traceStroke(event);
    const letters=stroke.letters;
    clearStroke();
    if(letters.length<2) return;
    suppressStrokeClick=true;
    selection=[];
    letters.forEach((letter,index)=>selectLetter(letter,index*.075));
  });
  for(const name of ['pointercancel','lostpointercapture']) {
    letterLayer.addEventListener(name,event=>{if(stroke?.id===event.pointerId) clearStroke();});
  }
  letterLayer.addEventListener('click',event=>{
    if(suppressStrokeClick && event.detail) event.stopPropagation();
    suppressStrokeClick=false;
  },true);
  const swimDuration=155;
  const sliceDuration=180;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const ease=t=>1-(1-t)**3;
  const flat=()=>locked || held;
  const announce=text=>{message.textContent=text;};
  const moves={up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]};
  function turnView(delta) {
    if(game.state.won) return;
    clearStroke();
    direction+=delta;
    orbitYaw-=delta*quarter;
    selection=[];
    cancelRoute();
    if(flat()&&game.level.letters.length&&!pending&&!game.state.forged) announce('The koi needs FISH. What can you read from here?');
    update();
  }
  document.getElementById('turn-left').addEventListener('click',()=>turnView(-1));
  document.getElementById('turn-right').addEventListener('click',()=>turnView(1));

  function selectLetter(glyph,delay=0) {
    if(game.state.won||drag||pending) return;
    if(!flat()) { locked=true; shutterChanged(); return; }
    const slots=game.projectedLetters(direction);
    const slot=slots.find(item=>item.letter===glyph);
    if(!slot) return;
    if(!selection.length && glyph!=='F') {
      announce('Start at the first letter of the word you see.');
      return;
    }
    if(selection.at(-1)?.letter===glyph) {
      selection.pop();
      update();
      return;
    }
    if(selection.length && slot.column!==selection.at(-1).column+1) {
      selection=glyph==='F'?[slot]:[];
      announce('Choose neighboring letters from left to right.');
      update();
      return;
    }
    selection.push(slot);
    const word=selection.map(item=>item.letter).join('');
    if('FISH'.startsWith(word)) cue('letter',word.length-1,delay);
    if(word==='FISH' && game.reads(direction,word,selection[0].column)) {
      pending={direction,first:selection[0].column};
      if(!pointer) {
        const rect=letterButtons.get(glyph).getBoundingClientRect();
        followPointer({clientX:rect.x+rect.width/2,clientY:rect.y+rect.height/2});
      }
      selection=[];
      cancelRoute();
      announce('FISH selected. Choose a glowing pool on the middle tier.');
    } else if(!'FISH'.startsWith(word)) {
      selection=glyph==='F'?[slot]:[];
      announce('That sequence did not make a word. Read the neighboring letters again.');
    }
    update();
  }
  function cancelRoute() {
    clearTimeout(routeTimer);
    routeTimer=null;
  }
  function followRoute(x,z) {
    if(!flat()||game.state.won) return;
    const {gate,launch}=game.level;
    let path=game.route(x,z);
    if(!path && (game.state.eaten||game.level.startsGrown) && x===gate.x && z===gate.z) {
      const approach=game.route(launch.x,launch.z);
      if(approach) path=[...approach,game.level.leap];
    }
    if(!path) { announce(game.level.currentHint||'No connected water route to that tile.'); return; }
    cancelRoute();
    let index=0;
    function advance() {
      routeTimer=null;
      if(!flat() || index>=path.length || game.state.won) return;
      const result=swim(...path[index++]);
      if(result==='swam'||result==='ate') routeTimer=setTimeout(advance,reduced.matches?85:swimDuration);
    }
    const pause=Math.max(0,160-(performance.now()-flash));
    if(pause && !reduced.matches) routeTimer=setTimeout(advance,pause+5);
    else advance();
  }
  const nextStage=document.getElementById('next-stage');
  nextStage.addEventListener('click',()=>{
    if(!game.state.won||liveSession||stageIndex+1>=voxelStages.length) return;
    game=createVoxelPond(voxelStages[++stageIndex]);
    tier=game.level.turningTier;
    loadLetters();
    reset();
  });
  function update() {
    const {eaten,won,forged,koi}=game.state;
    const strong=!!eaten||game.level.startsGrown;
    document.getElementById('chapter-title').textContent='KOI SHIFT · '+game.level.title.toUpperCase();
    document.title='Koi Shift — '+game.level.title;
    nextStage.hidden=!won||!!liveSession||stageIndex+1>=voxelStages.length;
    if(!nextStage.hidden) nextStage.textContent='Continue to the '+voxelStages[stageIndex+1].title;
    gateReady=!!strong&&!won&&!!game.route(game.level.launch.x,game.level.launch.z);
    const size=document.getElementById('size');
    size.textContent=won?'Gate crossed':strong?'Leap ready':'Young Koi';
    size.classList.toggle('gold',!!strong);
    shutter.hidden=won;
    document.body.classList.toggle('crossed',won);
    shutter.setAttribute('aria-pressed',flat());
    shutter.classList.toggle('on',flat());
    shutter.textContent=flat()?'SHIFT · Close shutter':'SHIFT · Open shutter';
    document.body.classList.toggle('flat',flat());
    const slots=game.projectedLetters(direction);
    if(slots.some((slot,index)=>letterLayer.children[index]!==letterButtons.get(slot.letter)) ||
        letterLayer.children.length!==slots.length) {
      letterLayer.replaceChildren(...slots.map(slot=>letterButtons.get(slot.letter)));
    }
    for(const [glyph,button] of letterButtons) {
      button.disabled=won||!!pending;
      button.setAttribute('aria-pressed',selection.some(slot=>slot.letter===glyph));
    }
    document.getElementById('camera').hidden=won;
    document.getElementById('turn-tier').hidden=flat()||won;
    carriedFish.hidden=!pending||!!liveSession;
    document.getElementById('cancel-placement').hidden=!pending;
    const atLaunch=koi.x===game.level.launch.x && koi.y===game.level.launch.y && koi.z===game.level.launch.z;
    const angle=direction*quarter;
    for(const button of document.querySelectorAll('#swim button')) {
      const [x,z]=moves[button.dataset.dir];
      const dx=Math.round(x*Math.cos(angle)+z*Math.sin(angle));
      const dz=Math.round(-x*Math.sin(angle)+z*Math.cos(angle));
      button.classList.toggle('gate-direction',atLaunch&&strong&&!won&&dx===game.level.leap[0]&&dz===game.level.leap[1]);
    }
    document.getElementById('swim').hidden=won||!!pending;
    document.getElementById('tip').textContent=won?game.level.title+' crossed':atLaunch&&strong?'Swim toward the gate or tap it to leap.':pending?'Drop on a glowing middle-tier pool.'
      :game.level.currentHint?game.level.currentHint
      :flat()?forged?'Swim along shared water edges in 2D.':'Turn the view. Tap or trace a word from left to right.'
      :eaten?'Drag teal water sideways or press [ / ] to turn the tier.':'Drag to look around · Tap amber or open SHIFT to read.';
  }
  function cancelPlacement() {
    pending=null;
    selection=[];
    announce('Placement cancelled. Read the letters again when ready.');
    update();
  }
  function bridgeHint() {
    const {launch}=game.level;
    if(game.route(launch.x,launch.z)) return flat()?'Tap the gold takeoff tile, then leap.':'Open SHIFT to swim to the gold takeoff tile.';
    return flat()?'Close SHIFT to move the water tier.':'Drag a teal water block sideways to connect the upper ledge.';
  }
  function shutterChanged() {
    if(flat()!==previousFlat) {
      clearStroke();
      cancelRoute();
      cancelDrag();
      selection=[];
      const droppedWord=!!pending && !flat();
      if(!flat()) pending=null;
      if(flat()&&!game.state.won) cue('shutter');
      if(!game.state.won) announce(droppedWord?'Shutter closed. No fish was placed.'
        :game.level.currentHint?game.level.currentHint
        :game.state.eaten?bridgeHint()
        :game.state.forged?'Swim to the golden fish.'
        :flat()?'Read the actual letters from this view. Turn the view if the word is hidden.'
        :game.level.opening);
    }
    previousFlat=flat();
    update();
  }
  shutter.addEventListener('click',()=>{
    locked=!flat();
    held=false;
    shutterChanged();
  });
  document.getElementById('cancel-placement').addEventListener('click',cancelPlacement);
  function reset() {
    clearStroke();
    cancelRoute();
    game.reset();
    held=false;locked=false;previousFlat=false;flash=-1000;jumpAt=-1000;
    drag=null;direction=0;yaw=orbitYaw=0;pitch=orbitPitch=.43;selection=[];pending=null;swimMotion=null;sliceMotion=null;
    announce(game.level.opening);
    update();
  }
  function koiPosition(now=performance.now()) {
    if(!swimMotion || reduced.matches) return game.state.koi;
    const t=clamp((now-swimMotion.start)/swimDuration,0,1);
    if(t===1) { swimMotion=null; return game.state.koi; }
    const from=swimMotion.from;
    const to=game.state.koi;
    return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t};
  }
  function manualSwim(dx,dz) {
    cancelRoute();
    const angle=direction*quarter;
    swim(Math.round(dx*Math.cos(angle)+dz*Math.sin(angle)),
        Math.round(-dx*Math.sin(angle)+dz*Math.cos(angle)));
  }
  function swim(dx,dz) {
    if(game.state.won||pending) return;
    const from=koiPosition();
    const result=game.step(dx,dz,{projection:flat()});
    if(!liveSession && (result==='swam'||result==='ate')) swimMotion={from,start:performance.now()};
    if(result==='ate') cue('grow');
    if(result==='victory') {
      jumpAt=liveSession?-1000:performance.now();
      cue('gate');
    }
    const copy={
      'against-current':'The eddy pushes the other way. Follow its arrow or turn it in 3D.',
      weak:'The gap needs a leap. Eat the gold fish to gain strength.',
      blocked:'No water across that edge. Follow the pale links between pools.',
      covered:'There is no water at this spot in the projection.',
      'depth-blocked':'No water on this tier in that direction. Hold SHIFT to connect across heights.',
      edge:'You reached the edge.',

      victory:game.level.victory
    };
    const ledge=game.level.launch;
    const tile=game.state.koi;
    if(result==='swam'&&!flat()&&tile.x===ledge.x-1&&tile.z===ledge.z&&tile.y!==ledge.y) {
      announce('The next water tile is higher. Hold SHIFT to join the two edges.');
    } else if(result==='ate') announce('The koi grew stronger. '+bridgeHint());
    else if(copy[result]) announce(copy[result]);
    update();
    return result;
  }
  const keyMoves={ArrowUp:moves.up,ArrowDown:moves.down,ArrowLeft:moves.left,ArrowRight:moves.right,w:moves.up,s:moves.down,a:moves.left,d:moves.right};
  addEventListener('keydown',event=>{
    if(liveSession) return;
    const key=event.key.toLowerCase();
    const movement=keyMoves[event.key]??keyMoves[key];
    if(key==='shift'&&!event.repeat&&!locked) {
      held=true;
      shutterChanged();
    } else if(key==='r') reset();
    else if(key==='escape') {
      cancelRoute();
      cancelDrag();
      if(pending) cancelPlacement();
      else {
        held=false;locked=false;selection=[];
        shutterChanged();
      }
    } else if(!flat()&&!game.state.won&&!drag&&!event.repeat&&(key==='['||key===']')) {
      nudgeTier(key===']'?1:-1);
    } else if(!event.repeat && (key==='q'||key==='e')) turnView(key==='e'?1:-1);
    else if(movement) { event.preventDefault();manualSwim(...movement); }
  });
  function releaseShutter() {
    if(held) {
      held=false;
      shutterChanged();
    }
  }
  addEventListener('keyup',event=>{if(event.key==='Shift') releaseShutter();});
  addEventListener('blur',()=>{
    cancelRoute();
    cancelDrag();
    releaseShutter();
  });
  document.getElementById('reset').addEventListener('click',reset);
  for(const button of document.querySelectorAll('#swim button')) button.addEventListener('click',()=>manualSwim(...moves[button.dataset.dir]));

  function flatHit(x,y) {
    return [...targets].reverse().find(tile=>insidePolygon(x,y,tile.points));
  }
  function blockHit(x,y) {
    return [...blockFaces].reverse().find(face=>insidePolygon(x,y,face.points));
  }
  function dropFish(hit) {
    if(!pending || !hit || !game.forge(pending.direction,pending.first,hit.x,hit.z)) {
      announce('Choose a glowing middle-tier pool. You can try another tile or cancel.');
      return;
    }
    cue('drop');
    pending=null;
    flash=liveSession?-1000:performance.now();
    announce('The golden fish landed. Swim over to it.');
    update();
  }
  function handleFlatTap(x,y) {
    const hit=flatHit(x,y);
    if(pending) dropFish(hit);
    else if(hit) followRoute(hit.x,hit.z);
  }
  function turnTier(turn) {
    if(flat()||!game.rotateTier(tier,turn)) return;
    swimMotion=null;
    const connected=game.route(game.level.launch.x,game.level.launch.z);
    cue(connected?'bridge':'turn');
    announce(connected?'The upper landing is connected. Open SHIFT and swim up.':'The tier turned. Look for a connection to the upper landing.');
    update();
  }
  function nudgeTier(turn) {
    if(flat()||game.state.won||drag||Math.abs(sliceAngle(performance.now()))>.01) return;
    turnTier(turn);
    sliceMotion={from:-turn*quarter,start:performance.now()};
  }
  document.getElementById('turn-tier').addEventListener('click',()=>nudgeTier(1));
  function sliceAngle(now) {
    if(drag?.kind==='slice') return clamp(drag.offset*.013,-quarter,quarter);
    if(!sliceMotion||reduced.matches) return 0;
    const t=clamp((now-sliceMotion.start)/sliceDuration,0,1);
    if(t===1) { sliceMotion=null; return 0; }
    return sliceMotion.from*(1-ease(t));
  }
  function cancelDrag() {
    if(drag?.kind==='slice') sliceMotion={from:sliceAngle(performance.now()),start:performance.now()};
    drag=null;
  }
  function startSceneDrag(event) {
    if(liveSession||event.button!==0||drag||game.state.won) return;
    const x=event.clientX,y=event.clientY;
    cancelRoute();
    const glyph=event.target.closest('#letters button')?.textContent;
    const letter=glyph && game.projectedLetters(direction).find(tile=>tile.letter===glyph);
    const hit=letter?{tier:letter.y,...letter}:flat()?flatHit(x,y):blockHit(x,y);
    const kind=flat()&&hit ? 'water' : !hit ? 'camera' : hit.tier===tier ? 'slice' : 'fixed';
    if(kind==='slice'&&Math.abs(sliceAngle(performance.now()))>.01) return;
    canvas.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,x,y,offset:0,vertical:0,distance:0,kind,hit,axisChosen:false};
  }
  canvas.addEventListener('pointerdown',startSceneDrag);
  letterLayer.addEventListener('pointerdown',event=>{
    if(!flat()) startSceneDrag(event);
  });
  canvas.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId) return;
    drag.offset=event.clientX-drag.x;
    drag.vertical=event.clientY-drag.y;
    drag.distance=Math.hypot(drag.offset,drag.vertical);
    if(!flat()&&!drag.axisChosen&&drag.distance>=7) {
      drag.axisChosen=true;
      if(drag.kind==='fixed'||Math.abs(drag.vertical)>Math.abs(drag.offset)) drag.kind='camera';
    }
  });
  function endDrag(event,commit) {
    if(drag?.id!==event.pointerId) return;
    const {offset,vertical,distance,kind,hit}=drag;
    const angle=sliceAngle(performance.now());
    drag=null;
    if(commit&&!flat()&&distance<7&&hit) {
      const tile=game.state.grid.get([hit.x,hit.tier,hit.z].join(','));
      if(tile?.letter) { locked=true; shutterChanged(); return; }
      if(tile?.type==='gate'&&game.state.koi.x===game.level.launch.x&&game.state.koi.z===game.level.launch.z) {
        swim(...game.level.leap);return;
      }
    }
    if(kind==='slice') {
      const turn=commit&&Math.abs(offset)>25 ? Math.sign(offset) : 0;
      if(turn) turnTier(turn);
      sliceMotion={from:angle-turn*quarter,start:performance.now()};
      if(commit) update();
    } else if(commit&&kind==='camera'&&!flat()&&distance>3) {
      orbitYaw-=offset*orbitSpeed();
      orbitPitch=tiltedPitch(vertical);
      direction=Math.round(-orbitYaw/quarter);
      update();
    } else if(commit&&kind==='camera'&&Math.abs(offset)>25) turnView(Math.sign(offset));
    else if(commit&&flat()&&distance<9) handleFlatTap(event.clientX,event.clientY);

  }
  canvas.addEventListener('pointerup',event=>endDrag(event,true));
  for(const event of ['pointercancel','lostpointercapture']) canvas.addEventListener(event,ev=>endDrag(ev,false));
  function resize() {
    const ratio=Math.min(devicePixelRatio||1,2);
    w=canvas.clientWidth;h=canvas.clientHeight;
    canvas.width=w*ratio;canvas.height=h*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  const topHud=document.querySelector('.tl'), bottomHud=document.querySelector('.bc');
  const orbitSpeed=()=>w<=640?.022:.012;
  const tiltedPitch=vertical=>clamp(orbitPitch-vertical*.012,.12,quarter);
  function frame(now) {
    const destination=flat()?1:0;
    blend=(liveSession||reduced.matches)?destination:blend+(destination-blend)*.17;
    if(Math.abs(blend-destination)<.001) blend=destination;
    const orbit=drag?.kind==='camera'?drag:null;
    const heading=flat()?-direction*quarter-clamp((orbit?.offset??0)*.009,-quarter,quarter)
      :orbitYaw-(orbit?.offset??0)*orbitSpeed();
    const elevation=flat()?quarter:tiltedPitch(orbit?.vertical??0);
    yaw=(liveSession||reduced.matches)?heading:yaw+(heading-yaw)*(orbit?1:.19);
    pitch=(liveSession||reduced.matches)?elevation:pitch+(elevation-pitch)*(orbit?1:.19);
    ({targets,blockFaces}=drawVoxelPond({
      ctx,w,h,sceneTop:topHud.offsetTop+topHud.offsetHeight+8,sceneBottom:liveSession?h-16:bottomHud.offsetTop-8,
      game,now,yaw,pitch,blend,isFlat:flat(),direction,turnAngle:sliceAngle(now),koi:koiPosition(now),
      sprites,letterButtons,pending,gateReady,jumpAt,reducedMotion:reduced.matches
    }));
    requestAnimationFrame(frame);
  }
  const positionLabel=({x,y,z})=>[x,y,z].join(', ');
  const replayControls=[letterLayer,document.querySelector('.bc'),document.getElementById('reset')];
  createVoxelReplay({
    getSteps:()=>game.level.solution,
    reset,
    enter() {
      cancelRoute();
      cancelDrag();
      liveSession={game,direction,orbitYaw,orbitPitch,locked:flat(),pending,selection,copy:message.textContent};
      game=createVoxelPond(game.level);
      for(const control of replayControls) control.inert=true;
      document.body.classList.add('replaying');
    },
    leave() {
      ({game,direction,orbitYaw,orbitPitch,locked,pending,selection}=liveSession);
      announce(liveSession.copy);
      liveSession=null;
      held=false;
      previousFlat=locked;
      flash=jumpAt=-1000;
      swimMotion=sliceMotion=null;
      for(const control of replayControls) control.inert=false;
      document.body.classList.remove('replaying');
      update();
    },
    execute(action,value) {
      switch(action) {
        case 'shutter': locked=value; shutterChanged(); break;
        case 'camera': turnView(value); break;
        case 'letter': selectLetter(value); break;
        case 'drop': dropFish({x:value[0],z:value[1]}); break;
        case 'swim': swim(...value); break;
        case 'tier': turnTier(value); break;
        default: throw new Error(`Unknown action: ${action}`);
      }
    },
    inspect() {
      const {koi,fish,eaten,won}=game.state;
      const {launch}=game.level;
      return {
        mode:flat()?'2D':'3D',
        word:game.projectedLetters(direction).map(slot=>slot.letter).join(''),
        koi:positionLabel(koi), fish:fish.map(positionLabel), eaten, won,
        selection:selection.map(slot=>slot.letter).join(''), placing:!!pending,
        connected:!won && !!game.route(launch.x,launch.z),
        atLaunch:positionLabel(koi)===positionLabel(launch)
      };
    }
  });
  update();
  requestAnimationFrame(frame);
})();
