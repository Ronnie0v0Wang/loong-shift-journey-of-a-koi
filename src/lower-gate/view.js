(() => {
  const level = LowerGateLevel;
  const game = createLowerGate(level);
  const canvas = document.getElementById('pond');
  const ctx = canvas.getContext('2d');
  const notice = document.getElementById('notice');
  const shutterButton = document.getElementById('shutter');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const startNotice = notice.textContent;
  const sprites = {};
  for (const [key,piece] of Object.entries({
    koi:{type:'koi',size:2}, grown:{type:'koi',size:3},
    fish:{type:'bait'}, rock:{type:'boulder'},
    lotus:{type:'lotus'}, gate:{type:'gate'}
  })) {
    const image = new Image();
    let svg = SpriteCatalog.render(piece).replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
    if (key==='fish') {
      const colors = {'#0284c7':'#cc872c','#7dd3fc':'#ffc84e','#bae6fd':'#ffe7a3','#e0f2fe':'#fff4cf','#38bdf8':'#f3a840'};
      svg = svg.replace(/#[0-9a-f]{6}/g, color=>colors[color] ?? color);
    }
    image.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    sprites[key] = image;
  }
  const camera = {yaw:.69,pitch:.57,mix:0};
  let drag, owner = null, locked = false, lastTap = null;
  let transition, flashTime = -1000, shakeTime = -1000, leapTime = -1000;
  let w=0,h=0, previous=0, displayedFlat=false;
  const flat = () => owner!==null || locked;
  const speak = message => { notice.textContent = message; };
  const directions = [[0,-1],[-1,0],[0,1],[1,0]];
  const keys = {
    ArrowUp:0, ArrowLeft:1, ArrowDown:2, ArrowRight:3,
    w:0, a:1, s:2, d:3
  };
  const tierButtons = [];
  for (const tier of [3,2,1]) {
    const row = document.createElement('div');
    row.className = 'tier';
    const label = document.createElement('span');
    label.textContent = tier===1 ? 'Tier 1 · Brass lock' : `Tier ${tier}`;
    row.append(label);
    for (const [direction,arrow,verb] of [[1,'↻','clockwise'],[-1,'↺','counterclockwise']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = arrow;
      button.setAttribute('aria-label',`Tier ${tier} ${verb} turn`);
      button.addEventListener('click',()=>turn(tier,direction));
      row.append(button);
      tierButtons.push(button);
    }
    document.getElementById('tiers').append(row);
  }
  const swimButtons = directions.map((_,i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = ['↑','←','↓','→'][i];
    button.setAttribute('aria-label',['Swim up','Swim left','Swim down','Swim right'][i]);
    button.addEventListener('click',()=>swim(i));
    document.getElementById('swim').append(button);
    return button;
  });
  function updateModes() {
    displayedFlat = flat();
    document.body.classList.toggle('flat',displayedFlat);
    shutterButton.setAttribute('aria-pressed',displayedFlat);
    document.getElementById('mode').textContent = displayedFlat
      ? (locked ? 'Overhead · Locked' : 'Overhead · Swim')
      : '3D · Turn tiers';
    for (const button of tierButtons) button.setAttribute('aria-disabled',displayedFlat || game.state.won);
    for (const button of swimButtons) button.setAttribute('aria-disabled',!displayedFlat || game.state.won);
  }
  function updateShutter() {
    if (flat()===displayedFlat) {
      updateModes();
      return;
    }
    updateModes();
    if (!displayedFlat || game.state.won) return;
    if (game.shutter()) {
      flashTime = performance.now();
      speak('FISH! A gold minnow falls into the pond. Swim around the boulder to eat it.');
    } else if (game.state.grown) {
      speak('The koi is stronger. Reach the gold takeoff tile and leap toward the waterfall.');
    } else if (game.state.forged) {
      speak('The gold minnow is still there. Follow the water to it.');
    } else {
      speak('Read the highest letter in each column. Close the shutter to rearrange them.');
    }
  }
  function pressShutter(source) {
    if (owner!==null) return;
    owner=source;
    const now=performance.now();
    if (lastTap?.source===source && now-lastTap.time<340) {
      locked=!locked;
      lastTap=null;
    } else {
      lastTap={source,time:now};
    }
    updateShutter();
  }
  function releaseShutter(source) {
    if (owner!==source) return;
    owner=null;
    updateShutter();
  }
  function turn(tier, direction) {
    if (flat()) { if (!game.state.won) speak('The shutter locks the tiers. Close it before turning.'); return; }
    if (transition && performance.now()-transition.start<200 && !reducedMotion.matches) return;
    const result=game.rotate(tier,direction);
    if (result==='locked') {
      shakeTime=performance.now();
      speak('The heavy boulder locks the brass socket. Tier 1 cannot turn.');
    } else if (result==='turned') {
      transition={tier,direction,start:performance.now()};
      speak(`Tier ${tier} turned 90°. Hold SHIFT to check the projection.`);
    }
  }
  function swim(index) {
    if (!flat()) { if (!game.state.won) speak('Hold SHIFT or double-tap the shutter to swim in overhead view.'); return; }
    if (!reducedMotion.matches && performance.now()-flashTime<160) return;
    const result=game.swim(...directions[index]);
    const messages={
      weak:'Eat the minnow to gain enough strength to leap.',
      gap:'There is no water here.',
      blocked:'An obstacle blocks the way. Try going around.',
      swam:game.state.grown ? 'Follow the water to the gold takeoff tile.' : 'Separated water levels connect in the overhead view.',
      ate:'The koi has grown. Reach the gold takeoff tile and swim toward the gate.',
      leap:'The koi crossed the Lower Gate!'
    };
    if (result==='leap') leapTime=performance.now();
    if (messages[result]) speak(messages[result]);
    updateModes();
  }
  addEventListener('keydown',event=>{
    if (event.target instanceof HTMLElement && event.target.closest('summary') && event.key!=='Shift') return;
    if (event.key==='Shift') {
      if (!event.repeat) pressShutter('keyboard');
      return;
    }
    if (/^[123]$/.test(event.key) && !event.repeat) {
      event.preventDefault();
      turn(Number(event.key), event.ctrlKey || event.altKey ? -1 : 1);
      return;
    }
    const direction=keys[event.key] ?? keys[event.key.toLowerCase()];
    if (direction!==undefined) { event.preventDefault(); swim(direction); }
    if (event.key==='Escape' && flat()) {
      owner=null; locked=false; lastTap=null; updateShutter();
    }
  });
  addEventListener('keyup',event=>{ if (event.key==='Shift') releaseShutter('keyboard'); });
  addEventListener('blur',()=>{ owner=null; drag=null; lastTap=null; updateShutter(); });
  shutterButton.addEventListener('pointerdown',event=>{
    if (event.button!==0) return;
    shutterButton.setPointerCapture(event.pointerId);
    pressShutter('button');
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    shutterButton.addEventListener(type,()=>releaseShutter('button'));
  }
  shutterButton.addEventListener('click',event=>{
    if (event.detail!==0) return;
    locked=!locked;
    lastTap=null;
    updateShutter();
  });
  canvas.addEventListener('pointerdown',event=>{
    if (flat() || event.button!==0) return;
    canvas.setPointerCapture(event.pointerId);
    drag={x:event.clientX,y:event.clientY};
  });
  canvas.addEventListener('pointermove',event=>{
    if (!drag || flat()) return;
    camera.yaw+=(event.clientX-drag.x)*.012;
    camera.pitch=Math.max(.12,Math.min(1.44,camera.pitch+(event.clientY-drag.y)*.009));
    drag={x:event.clientX,y:event.clientY};
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,()=>{drag=null;});
  document.getElementById('reset').addEventListener('click',()=>{
    game.reset();
    owner=null; locked=false; lastTap=null; transition=null;
    flashTime=shakeTime=leapTime=-1000;
    speak(startNotice);
    updateModes();
  });

  function resize() {
    const scale=Math.min(devicePixelRatio||1,2);
    const rect=canvas.getBoundingClientRect();
    w=rect.width; h=rect.height;
    canvas.width=Math.round(w*scale);
    canvas.height=Math.round(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  function render(now) {
    const dt=Math.min(32,now-previous);
    previous=now;
    const target=flat()?1:0;
    camera.mix=reducedMotion.matches ? target : camera.mix+(target-camera.mix)*(1-Math.exp(-dt/52));
    if (Math.abs(camera.mix-target)<.001) camera.mix=target;
    const mix=camera.mix;
    const yaw=Math.atan2(Math.sin(camera.yaw),Math.cos(camera.yaw))*(1-mix);
    const pitch=camera.pitch+(Math.PI/2-camera.pitch)*mix;
    const c=Math.cos(yaw),s=Math.sin(yaw),p=Math.cos(pitch),q=Math.sin(pitch);
    const scale=Math.min(w*.144,h*.151);
    const offset=!reducedMotion.matches && now-shakeTime<240 ? Math.sin((now-shakeTime)/13)*4*(1-(now-shakeTime)/240) : 0;
    const project=([x,y,z])=>{
      x-=1.5; z-=1.85; y-=1.15;
      const horizontal=x*c+z*s, forward=z*c-x*s;
      const depth=forward*p+y*q;
      const factor=1+(1-mix)*(8.5/(8.5-depth)-1);
      return [w/2+horizontal*scale*factor+offset, h*.49+(forward*q-y*p)*scale*factor,depth,factor];
    };
    const queue=[];
    function face(vertices,color,stroke='#37545c') {
      const points=vertices.map(project);
      queue.push({
        depth:points.reduce((sum,point)=>sum+point[2],0)/points.length,
        paint(){
          ctx.beginPath();
          points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
          ctx.closePath(); ctx.fillStyle=color;ctx.fill();
          ctx.lineWidth=1;ctx.strokeStyle=stroke;ctx.stroke();
        }
      });
    }
    function cube(x,y,z,half,depth,colors) {
      const l=x-half,r=x+half,f=z-half,b=z+half,d=y-depth;
      if (-s*p<-.001) face([[l,y,f],[l,y,b],[l,d,b],[l,d,f]],colors[1]);
      if (-s*p>.001) face([[r,y,f],[r,y,b],[r,d,b],[r,d,f]],colors[1]);
      if (c*p>.001) face([[l,y,b],[r,y,b],[r,d,b],[l,d,b]],colors[2]);
      if (c*p<-.001) face([[l,y,f],[r,y,f],[r,d,f],[l,d,f]],colors[2]);
      face([[l,y,f],[r,y,f],[r,y,b],[l,y,b]],colors[0]);
    }
    function badge(x,y,z,value,color,priority=.07,small=false) {
      const [a,b,d,f]=project([x,y,z]);
      queue.push({depth:d+priority,paint(){
        const size=scale*f*(small?.32:.49), width=size*1.21;
        ctx.fillStyle=color;
        ctx.beginPath();ctx.roundRect(a-width/2,b-size/2,width,size,4);ctx.fill();
        ctx.font=`800 ${size*.77}px ui-monospace, monospace`;
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#182d33';ctx.fillText(value,a,b);
      }});
    }
    function sprite(name,x,y,z,ratio,priority=.09,flatLift=0){
      const [a,b,d,f]=project([x,y,z]);
      const image=sprites[name];
      if (!image.complete || !image.naturalWidth) return;
      const size=scale*f*ratio;
      queue.push({depth:d+priority,paint(){ctx.drawImage(image,a-size/2,b-size/2-size*.22+flatLift,size,size);}});
    }
    function ring(x,y,z,color,ratio) {
      const [a,b,d,f]=project([x,y,z]);
      queue.push({depth:d+.035,paint(){
        ctx.beginPath();ctx.ellipse(a,b,scale*f*ratio,scale*f*ratio*Math.max(.26,q),0,0,Math.PI*2);
        ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
      }});
    }
    ctx.clearRect(0,0,w,h);
    const backdrop=ctx.createRadialGradient(w*.5,h*.48,12,w*.5,h*.48,Math.max(w,h)*.7);
    backdrop.addColorStop(0,'#23474a');backdrop.addColorStop(1,'#102329');
    ctx.fillStyle=backdrop;ctx.fillRect(0,0,w,h);
    for (let z=0;z<level.size;z++) for(let x=0;x<level.size;x++) {
      const surface=game.height(x,z);
      const y=surface===undefined ? -.25 : surface*(1-mix);
      if (surface===undefined) {
        if (mix>.35) face([[x-.46,y,z-.46],[x+.46,y,z-.46],[x+.46,y,z+.46],[x-.46,y,z+.46]],'#142d32','#29464b');
        continue;
      }
      cube(x,y,z,.47,.29,['#3d8d8e','#235c67','#286b73']);
    }
    for (const [x,z] of level.rocks) {
      const y=game.height(x,z)*(1-mix);
      ring(x,y+.015,z,'#f7cb77',.40);
      sprite('rock',x,y+.22,z,.99);
    }
    for(const [x,z] of level.lotus) sprite('lotus',x,game.height(x,z)*(1-mix)+.14,z,.84);
    for (const letter of game.state.letters) {
      if (mix>.55) continue;
      let {x,z}=letter;
      if (transition?.tier===letter.y && !reducedMotion.matches) {
        const progress=Math.min(1,(now-transition.start)/200);
        const angle=(1-progress)**2*-transition.direction*Math.PI/2;
        const dx=x-1.5,dz=z-1.5;
        x=1.5+dx*Math.cos(angle)-dz*Math.sin(angle);
        z=1.5+dx*Math.sin(angle)+dz*Math.cos(angle);
      }
      cube(x,letter.y,z,.32,.23,[letter.y===3?'#ffdeb0':'#b9d8de','#846951','#a08063']);
      badge(x,letter.y+.20,z,letter.glyph,letter.y===3?'#ffdeb0':'#b9d8de');
    }
    if (game.state.forged&&!game.state.grown) {
      const [x,z]=level.fish;
      const elapsed=now-flashTime-160;
      const jump=elapsed<420&&!reducedMotion.matches ? Math.sin(Math.max(0,elapsed)*Math.PI/420)*.68 : 0;
      if (elapsed>=0 || reducedMotion.matches) sprite('fish',x,game.height(x,z)*(1-mix)+.13+jump,z,.77);
    }
    const [lx,lz]=level.launch;
    const [gx,gz,gy]=level.gate;
    const launchY=game.height(lx,lz)*(1-mix);
    ring(lx,launchY+.02,lz,'#ffe0a0',.34);
    badge(lx,launchY+.04,lz+.24,'↓','#f4cf84',.12,true);
    if (mix>.55) {
      for(const letter of game.projectWord().values()) {
        const y=(game.height(letter.x,letter.z)??0)*(1-mix);
        badge(letter.x-.26,y+.015,letter.z-.25,letter.glyph,game.state.forged?'#f7d690':'#c6e2e1',4,true);
      }
    }
    const gateY=gy*(1-mix);
    cube(gx,gateY,gz,.47,.30,['#c7a66a','#695c47','#83724e']);
    sprite('gate',gx,gateY+.36,gz,1.06);
    const [kx,kz]=game.state.koi;
    const progress=Math.min(1,Math.max(0,(now-leapTime)/490));
    if (game.state.won && progress<1 && !reducedMotion.matches) {
      sprite('grown',lx+(gx-lx)*progress,launchY+(gateY-launchY)*progress+.3+Math.sin(progress*Math.PI),lz+(gz-lz)*progress,.98);
    } else {
      const standing=game.state.won ? gateY : game.height(kx,kz)*(1-mix);
      sprite(game.state.grown?'grown':'koi',kx,standing+.25,kz,game.state.grown?1.04:.87,.28);
    }
    queue.sort((a,b)=>a.depth-b.depth).forEach(item=>item.paint());
    if (now-flashTime<160 && !reducedMotion.matches) {
      ctx.fillStyle=`rgba(255,209,112,${.27*(1-(now-flashTime)/160)})`;
      ctx.fillRect(0,0,w,h);
    }
    requestAnimationFrame(render);
  }
  updateModes();
  requestAnimationFrame(render);
})();
