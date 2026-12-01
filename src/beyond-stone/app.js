(() => {
  const requestedDebug=new URLSearchParams(location.search).get('debug');
  const debugMatch=document.body.dataset.debugEnabled==='true'&&/^(lower|middle|upper)-([12])$/.exec(requestedDebug??'');
  let stageIndex=debugMatch?voxelStages.findIndex(stage=>stage.key===debugMatch[1]):0;
  const clearedGates=new Set();
  const secondRunKey='koi-shift-second-journey';
  let secondJourney=debugMatch?.[2]==='2';
  let returnUnlocked=false;
  if(!debugMatch) {
    try { returnUnlocked=localStorage.getItem(secondRunKey)==='unlocked'; } catch {}
  }
  function stageFor(index) {
    const stage=voxelStages[index];
    return secondJourney&&stage.returnStage?stage.returnStage:stage;
  }
  let game=createVoxelPond(stageFor(stageIndex));
  const openingLine=()=>secondJourney&&game.level.story?.returning?game.level.story.returning:game.level.opening;
  const canLookBeneath=()=>secondJourney&&!!game.level.art?.underside;
  const canEnterTimeGate=()=>game.state.won&&game.level.key==='upper'&&
    ['lower','middle','upper'].every(key=>clearedGates.has(key));
  const canvas=document.getElementById('scene'),ctx=canvas.getContext('2d');
  const message=document.getElementById('message'), shutter=document.getElementById('shutter');
  const storyPanel=document.getElementById('chapter-story');
  const sidePanels=matchMedia('(min-width: 1000px) and (min-height: 480px)');
  const compactScreen=matchMedia('(max-width: 640px)');
  const chapterNarrative=document.getElementById('chapter-narrative');
  const discoveries=document.getElementById('chapter-discoveries');
  const foundStories=new Set();
  function revealStory(text) {
    if(!text||foundStories.has(text)) return;
    foundStories.add(text);
    const line=document.createElement('p');
    line.textContent=text;
    discoveries.append(line);
    storyPanel.open=true;
  }
  message.textContent=openingLine();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const colors={'#0284c7':'#cc872c','#7dd3fc':'#ffc84e','#bae6fd':'#ffe7a3','#e0f2fe':'#fff4cf','#38bdf8':'#f3a840'};
  const bait=SpriteCatalog.render({type:'bait'}).replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"')
    .replace(/#[0-9a-f]{6}/g,color=>colors[color]??color);
  const goldFish=new Image();
  goldFish.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(bait);
  const sprites={goldFish};
  const clawPreview=VoxelPropLibrary.renderClawOffscreen(0,'broken').toDataURL();
  let w,h,yaw=0,pitch=.43,direction=0,blend=0,held=false,locked=false,drag=null;
  let orbitYaw=0,orbitPitch=pitch;
  let gateReady=false,shiftAt=-Infinity,struckAt=-Infinity,ended=false,lastSig='';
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
    playSound(event,note,delay);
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
  const announce=text=>{if(text!=null) message.textContent=text;};
  const moves={up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]};
  function findFitHint() {
    const {word,wordDirection,story}=game.level;
    const visible=((direction%4)+4)%4===wordDirection &&
      game.projectedLetters(direction).some(slot=>game.reads(direction,word,slot.column));
    return visible
      ? (flat()?'Step 1/5 · Drag across F → I → T to forge the dragon claw.':'Step 1/5 · Open SHIFT (2D), then drag across F → I → T.')
      : story.find;
  }
  function turnView(delta) {
    if(game.state.won) return;
    clearStroke();
    direction+=delta;
    orbitYaw-=delta*quarter;
    selection=[];
    cancelRoute();
    if(flat()&&game.level.letters.length&&!pending&&!game.state.forged) announce(game.level.upper?upperHint():game.level.fitTile?findFitHint():'The koi needs FISH. What can you read from here?');
    update();
  }
  document.getElementById('turn-left').addEventListener('click',()=>turnView(-1));
  document.getElementById('turn-right').addEventListener('click',()=>turnView(1));

  const knownWords=['FISH','FIT','SHIFT','HIT'];
  function explainInactiveWord(word,targets) {
    if(knownWords.some(known=>known!==word&&known.startsWith(word))) return false;
    announce(knownWords.includes(word)
      ? `${word} is readable here. This gate responds to ${targets.join(' or ')}.`
      : `${word} does not activate this gate. Look for ${targets.join(' or ')}.`);
    return true;
  }
  function selectUpper(glyph,delay=0) {
    const s=game.state,words=game.level.words;
    if(s.won||s.armed||drag) return;
    if(!flat()) { locked=true; shutterChanged(); return; }
    const slot=game.projectedLetters(direction).find(item=>item.letter===glyph);
    if(!slot) return;
    if(selection.at(-1)?.letter===glyph) { selection.pop(); update(); return; }
    if(selection.length && slot.column!==selection.at(-1).column+1) selection=[];
    selection.push(slot);
    const text=selection.map(item=>item.letter).join('');
    const spec=words.find(item=>item.w===text);
    if(words.some(item=>item.w.startsWith(text))) cue('letter',Math.min(3,text.length-1),delay);
    if(spec) {
      const first=selection[0].column;
      selection=[];
      const outcome=game.castUpperWord(direction,spec.w,first,canLookBeneath());
      const copy={
        'wrong-face':'Turn the view until the letters read from left to right.',
        'already-open':'The gate is already open.',
        opened:'The gate opens.',
        'return-first':'This word will matter when you return through time.',
        'look-beneath':'Something is hidden beneath the cube. Use Look beneath first.',
        armed:'Press SHIFT again or tap Strike to cut the beam.'
      };
      if(outcome==='opened') cue('bridge');
      if(outcome==='armed') cancelRoute();
      announce(copy[outcome]);
    } else if(!words.some(item=>item.w.startsWith(text))) {
      if(explainInactiveWord(text,words.map(item=>item.w))) selection=[];
    }
    update();
  }
  function selectLetter(glyph,delay=0) {
    if(game.level.upper) return selectUpper(glyph,delay);
    if(game.state.won||game.state.fitted||game.state.armed||drag||pending) return;
    const target=game.level.word??'FISH';
    if(!flat()) { locked=true; shutterChanged(); return; }
    const slots=game.projectedLetters(direction);
    const slot=slots.find(item=>item.letter===glyph);
    if(!slot) return;
    if(selection.at(-1)?.letter===glyph) {
      selection.pop();
      update();
      return;
    }
    if(selection.length && slot.column!==selection.at(-1).column+1) {
      selection=glyph===target[0]?[slot]:[];
      announce('Choose neighboring letters from left to right.');
      update();
      return;
    }
    selection.push(slot);
    const word=selection.map(item=>item.letter).join('');
    if(target.startsWith(word)) cue('letter',word.length-1,delay);
    if(word===target && game.reads(direction,word,selection[0].column)) {
      if(game.level.wordDirection!==undefined && ((direction%4)+4)%4!==game.level.wordDirection) {
        selection=[];
        announce(game.level.story.wrongFace);
        update();
        return;
      }
      pending={direction,first:selection[0].column};
      if(game.level.fitTile) {
        game.state.shifted=true;
        revealStory(game.level.story?.reflection);
      }
      if(!pointer) {
        const rect=letterButtons.get(glyph).getBoundingClientRect();
        followPointer({clientX:rect.x+rect.width/2,clientY:rect.y+rect.height/2});
      }
      selection=[];
      cancelRoute();
      announce(game.level.story?.fit||'FISH selected. Choose a glowing pool on the middle tier.');
    } else if(!target.startsWith(word)) {
      if(explainInactiveWord(word,[target])) selection=[];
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
    if(!path && !game.level.upper && (game.state.eaten||game.level.startsGrown) && x===gate.x && z===gate.z) {
      const approach=game.route(launch.x,launch.z);
      if(approach) path=[...approach,game.level.leap];
    }
    if(!path&&game.level.upper&&x===gate.x&&z===gate.z) { announce('Too far to leap. Only the takeoff stone can throw you across the gap.'); return; }
    if(!path) { announce(game.level.fitTile?(game.state.fitted?'Not reachable: in 2D, pools connect only when they touch and an arrow lets you leave. Cyan glow = where you can go.':mirrorHint()):game.level.currentHint||'No connected water route to that tile.'); return; }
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
  const underside=document.getElementById('underside');
  underside.addEventListener('click',()=>{
    if(!canLookBeneath()||flat()||game.state.won) return;
    orbitPitch=orbitPitch<0?.43:-quarter;
    if(game.level.story?.underside) {
      announce(orbitPitch<0?(game.state.eaten?'Return to the surface and connect the route to the gate.':'Return to the surface, then find FISH and feed.'):openingLine());
    }
    update();
  });
  function loadStage(index) {
    game=createVoxelPond(stageFor(index));
    stageIndex=index;
    tier=game.level.turningTier;
    loadLetters();
    reset();
  }
  const returnJourney=document.getElementById('return-journey');
  returnJourney.addEventListener('click',()=>{
    if(!returnUnlocked||debugMatch||secondJourney||stageIndex!==0) return;
    secondJourney=true;
    clearedGates.clear();
    loadStage(0);
  });
  const timeGate=document.getElementById('time-gate');
  timeGate.addEventListener('click',()=>{
    if(!canEnterTimeGate()) return;
    secondJourney=true;
    if(!debugMatch) {
      returnUnlocked=true;
      try { localStorage.setItem(secondRunKey,'unlocked'); } catch {}
    }
    clearedGates.clear();
    loadStage(voxelStages.findIndex(stage=>stage.key==='lower'));
  });
  const nextStage=document.getElementById('next-stage');
  nextStage.addEventListener('click',()=>{
    if(!game.state.won||stageIndex+1>=voxelStages.length) return;
    loadStage(stageIndex+1);
  });
  function mirrorHint() {
    if(!game.state.fitted) return findFitHint();
    const {x,y,z}=game.state.koi;
    const {launch}=game.level;
    if(x===launch.x&&y===launch.y&&z===launch.z) return 'Step 5/5 · Swim toward the gate, or tap it, to leap.';
    if(gateReady) return flat()?'Step 5/5 · Connected! Tap the gold takeoff tile, then the gate.':'Step 5/5 · Connected! Open SHIFT (2D) and tap the gold takeoff tile.';
    if(y!==tier) return flat()?'Step 3/5 · Swim onto the raised blue water layer (cyan glow = where you can go).':'Step 3/5 · Open SHIFT (2D) and swim onto the raised blue water layer.';
    return flat()?'Step 4/5 · Close SHIFT (back to 3D), then press ↻ Turn water layer.':'Step 4/5 · Press ↻ Turn water layer until its arrow points at the gold takeoff tile. The koi rides along.';
  }
  const strikeBtn=document.getElementById('strike'),river=document.getElementById('river'),gorge=document.querySelector('.gorge');
  function undersideLine() {
    const {story}=game.level;
    return game.state.eaten?story?.undersideAfter??story?.underside:story?.underside;
  }
  function upperHint() {
    const s=game.state,{x,y,z}=s.koi,l=game.level.launch;
    if(s.armed||s.won) return null;
    if(x===l.x&&y===l.y&&z===l.z&&!s.opened) return 'The gate does not stir. It wants to be asked.';
    if(gateReady) return 'The takeoff stone glows. Beyond the gap, Heaven waits.';
    if(s.seen) return 'Turn the view to read HIT and sever the beam.';
    if(s.opened) return 'The gate has opened. The river has not yet found its way to it.';
    if(y===tier) return 'The eddy turns beneath you, patient as the moon.';
    if(flat()) return game.level.story?.flatten??'Flattened, the cube lies open. Its letters read true only from the right side.';
    return game.level.opening;
  }
  function upperTip() {
    if(game.state.armed) return 'PRESS [SHIFT] TO STRIKE';
    const v=flat()?['+Z','+X','-Z','-X'][((direction%4)+4)%4]:pitch<-.9?'-Y':'+Y';
    return flat()?'VIEW: '+v+' · release [SHIFT] to return':'DRAG TO ROTATE · HOLD [SHIFT] — FLATTEN · VIEW: '+v;
  }
  function strike() {
    if(!game.strikeBeam()) return;
    struckAt=performance.now();
    cue('gate');
    update();
  }
  strikeBtn.addEventListener('click',strike);
  function update() {
    const {eaten,won,forged,koi}=game.state;
    if(chapterNarrative.textContent!==game.level.chapter) chapterNarrative.textContent=game.level.chapter;
    const strong=!!eaten||game.level.startsGrown;
    document.getElementById('chapter-title').textContent='KOI SHIFT · '+game.level.title.toUpperCase()+(game.level.upper?' · VIEW: '+(flat()?['+Z','+X','-Z','-X'][((direction%4)+4)%4]:pitch<-.9?'-Y':'+Y'):'');
    strikeBtn.hidden=!(game.state.armed&&!game.state.struck);
    document.title='Koi Shift — '+game.level.title;
    timeGate.hidden=!canEnterTimeGate();
    returnJourney.hidden=!returnUnlocked||!!debugMatch||secondJourney||stageIndex!==0||won;
    document.getElementById('journey-label').textContent=secondJourney?'Return journey':'First journey';
    nextStage.hidden=!won||stageIndex+1>=voxelStages.length;
    if(!nextStage.hidden) nextStage.textContent='Continue to the '+voxelStages[stageIndex+1].title;
    gateReady=!!strong&&!won&&!!game.route(game.level.launch.x,game.level.launch.z)&&(!game.level.sealed||game.state.opened);
    const size=document.getElementById('size');
    size.textContent=game.state.struck?'River freed':won?'Gate crossed':game.level.upper?(game.state.opened?'Gate open':'Gate sealed'):game.level.fitTile?(game.state.fitted?'Claw fitted':'Claw needed'):strong?'Leap ready':'Young Koi';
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
      button.disabled=won||game.state.fitted||!!pending;
      button.setAttribute('aria-pressed',selection.some(slot=>slot.letter===glyph));
    }
    document.getElementById('camera').hidden=won;
    underside.hidden=flat()||won||!canLookBeneath();
    underside.textContent=orbitPitch<0?'Return to pond':'Look beneath';
    underside.setAttribute('aria-pressed',String(orbitPitch<0));
    const turnTierButton=document.getElementById('turn-tier');
    turnTierButton.hidden=flat()||won;
    turnTierButton.textContent='↻ Turn water layer';
    turnTierButton.setAttribute('aria-label','Turn the water layer clockwise');
    carriedFish.hidden=!pending;
    carriedFish.src=pending&&game.level.fitTile?clawPreview:goldFish.src;
    const wordGoal=document.getElementById('word-goal');
    wordGoal.hidden=!game.level.fitTile||!!pending||game.state.fitted||won;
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
    document.getElementById('tip').textContent=game.state.struck?'The river flows free.':won?game.level.title+' crossed':game.level.upper?upperTip():atLaunch&&strong?'Swim toward the gate or tap it to leap.':pending?(game.level.fitTile?'Tap the glowing dark socket to plug in the claw.':'Drop on a glowing middle-tier pool.')
      :game.level.fitTile?mirrorHint()
      :game.level.currentHint?game.level.currentHint
      :flat()?forged?'Swim along shared water edges in 2D.':'Turn the view. Tap or trace a word from left to right.'
      :orbitPitch<0&&undersideLine()?'Return to the pond when ready.'
      :eaten?(game.level.story?.turn??'Drag a ↻ tile sideways to turn the water layer.'):'Drag to look around · Tap amber or open SHIFT to read.';
    if(game.level.upper) {
      const sig=[won,game.state.armed,game.state.opened,game.state.seen,gateReady,koi.y===tier,flat(),atLaunch].join();
      if(sig!==lastSig) { lastSig=sig; announce(upperHint()); }
    }
  }
  function cancelPlacement() {
    pending=null;
    selection=[];
    announce(game.level.fitTile?'Claw placement cancelled. Spell FIT to claim the claw again.':'Placement cancelled. Read the letters again when ready.');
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
      if(!game.state.won) announce(droppedWord?(game.level.fitTile?'Claw placement cancelled. Spell FIT again.':'Shutter closed. No fish was placed.')
        :flat()&&game.level.story?.flatten&&!game.state.forged&&!game.state.opened?game.level.story.flatten
        :game.level.upper?upperHint()
        :game.level.fitTile?mirrorHint()
        :game.level.currentHint?game.level.currentHint
        :game.state.eaten?bridgeHint()
        :game.state.forged?'Swim to the golden fish.'
        :flat()?'Read the actual letters from this view. Turn the view if the word is hidden.'
        :openingLine());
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
    foundStories.clear();
    discoveries.replaceChildren();
    storyPanel.open=!compactScreen.matches;
    struckAt=-Infinity;ended=false;lastSig='';held=false;locked=false;previousFlat=false;flash=-1000;jumpAt=-1000;shiftAt=-Infinity;
    drag=null;direction=0;yaw=orbitYaw=0;pitch=orbitPitch=.43;selection=[];pending=null;swimMotion=null;sliceMotion=null;
    announce(openingLine());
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
    if(game.state.won||game.state.armed||pending) return;
    const from=koiPosition();
    const result=game.step(dx,dz,{projection:flat()});
    if(result==='swam'||result==='ate') swimMotion={from,start:performance.now()};
    if(result==='ate') {
      cue('grow');
      if(game.state.eaten===1) shiftAt=performance.now();
    }
    if(result==='victory') {
      clearedGates.add(game.level.key);
      revealStory(game.level.victory);
      jumpAt=performance.now();
      cue('gate');
    }
    const copy={
      unfitted:'Fit the claw into the socket first.',
      sealed:'The gate does not stir. It wants to be asked.',
      'against-current':game.level.story?.current??'The current pushes back. This pool lets go only the way its arrow points.',
      weak:'The gap needs a leap. Eat the gold fish to gain strength.',
      blocked:'Stone, not water. The pale links show where pools truly meet.',
      covered:'From above, only stone lies here.',
      'depth-blocked':'That water lies at another depth. Flatten the world to cross it.',
      edge:'You reached the edge.',
      victory:canEnterTimeGate()?'Enter the Time Gate to return to the falls.':'Gate crossed.'
    };
    const ledge=game.level.launch;
    const tile=game.state.koi;
    if(result==='swam'&&!flat()&&tile.x===ledge.x-1&&tile.z===ledge.z&&tile.y!==ledge.y) {
      announce('The next water tile is higher. Hold SHIFT to join the two edges.');
    } else if(result==='ate') {
      announce(canLookBeneath()?'Your scales have turned gold. Use Look beneath to compare the tail.':bridgeHint());
    }
    else if(copy[result]) announce(copy[result]);
    update();
    if(result==='swam'&&game.level.fitTile) announce(mirrorHint());
    return result;
  }
  const keyMoves={ArrowUp:moves.up,ArrowDown:moves.down,ArrowLeft:moves.left,ArrowRight:moves.right,w:moves.up,s:moves.down,a:moves.left,d:moves.right};
  addEventListener('keydown',event=>{
    const key=event.key.toLowerCase();
    const movement=keyMoves[event.key]??keyMoves[key];
    if(key==='shift'&&game.state.armed&&!game.state.struck) {
      if(!event.repeat) strike();
    } else if(key==='shift'&&!event.repeat&&!locked) {
      held=true;
      shutterChanged();
    } else if(key==='r') reset();
    else if(key==='escape') {
      cancelRoute();
      cancelDrag();
      if(game.state.armed&&!game.state.won) {
        game.state.armed=false;
        selection=[];
        announce('Strike cancelled. Read HIT to aim again.');
        update();
      } else if(pending) cancelPlacement();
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
      announce(game.level.fitTile?'Tap the glowing dark socket to plug in the claw.':'Choose a glowing middle-tier pool. You can try another tile or cancel.');
      return;
    }
    cue('drop');
    pending=null;
    flash=performance.now();
    announce(game.level.story?.placed||game.level.story?.drop||'The golden fish landed. Swim over to it.');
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
    announce(game.level.upper?(connected?'The currents link at last.':'The river shifts beneath the cube.'):connected?'The launch tile is now connected. Open SHIFT and swim along the route.'
      :game.level.fitTile?'Keep turning ↻ until the arrow points at the gold takeoff tile.':'The tier turned. Look for a connection to the upper landing.');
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
    if(event.button!==0||drag||game.state.won) return;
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
  const tiltedPitch=vertical=>clamp(orbitPitch-vertical*.012,canLookBeneath()?-quarter:.12,quarter);
  function frame(now) {
    const destination=flat()?1:0;
    blend=reduced.matches?destination:blend+(destination-blend)*.17;
    if(Math.abs(blend-destination)<.001) blend=destination;
    const orbit=drag?.kind==='camera'?drag:null;
    const heading=flat()?-direction*quarter-clamp((orbit?.offset??0)*.009,-quarter,quarter)
      :orbitYaw-(orbit?.offset??0)*orbitSpeed();
    const elevation=flat()?quarter:tiltedPitch(orbit?.vertical??0);
    yaw=reduced.matches?heading:yaw+(heading-yaw)*(orbit?1:.19);
    pitch=reduced.matches?elevation:pitch+(elevation-pitch)*(orbit?1:.19);
    const te=game.state.struck?(reduced.matches?7:(now-struckAt)/1000):0, fade=te?1-clamp((te-3)/2,0,1):1;
    river.style.opacity=te?clamp((te-3)/2,0,1):0;gorge.style.opacity=fade;letterLayer.style.opacity=fade;
    if(game.level.upper&&canLookBeneath()&&!game.state.seen&&!flat()&&pitch<-.9&&!game.state.won) {
      game.revealAncestor();revealStory(game.level.story?.recognition);update();
    }
    if(canLookBeneath()&&!flat()&&pitch<-.9&&!game.state.won) revealStory(undersideLine());
    ({targets,blockFaces}=drawVoxelPond({
      ctx,w,h,
      sceneLeft:sidePanels.matches?topHud.offsetLeft+topHud.offsetWidth+6:0,
      sceneRight:sidePanels.matches?bottomHud.offsetLeft-6:w,
      sceneTop:sidePanels.matches?10:topHud.offsetTop+topHud.offsetHeight+6,
      sceneBottom:sidePanels.matches?h-10:bottomHud.offsetTop-6,
      game,now,yaw,pitch,blend,isFlat:flat(),direction,turnAngle:sliceAngle(now),koi:koiPosition(now),
      sprites,letterButtons,pending,gateReady,jumpAt,shiftAt,showUnderside:canLookBeneath(),reducedMotion:reduced.matches,fade,struck:game.state.struck,te
    }));
    if(te) drawVoxelEnding(ctx,w,h,now,te,fade,reduced.matches);
    if(te>6.5&&!ended) { ended=true;revealStory('No gates, no grids—only the endless river.');announce('The river flows free.'); }
    requestAnimationFrame(frame);
  }
  storyPanel.open=!compactScreen.matches;
  update();
  requestAnimationFrame(frame);
})();
