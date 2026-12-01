function insidePolygon(x,y,points) {
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const a=points[i],b=points[j];
    if((a.y>y)!==(b.y>y) && x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x) inside=!inside;
  }
  return inside;
}
const waterMaterial=['#278dd799','#1557a771','#186abb79','#77d1ff'];
const materials={
  mirror: ['#87c9e6a0','#1b4967a0','#366d8fa8','#b9efff'],
  socket: ['#24465d','#101f37','#14324d','#ad8a58'],
  base:   ['#24324e','#111a32','#192541','#354469'],
  water:  waterMaterial,
  middle: ['#38bca182','#10796caa','#168a83aa','#9aeee0'],
  launch: ['#659fbb99','#396590aa','#47819eaa','#ffdd8f'],
  gate:   ['#449785','#18483f','#276d5e','#9aedd3'],
  letter: ['#ffd477','#ae6e24','#d7973f','#ffeab1']
};
const cubeDepth=.90;
function drawVoxelPond({ctx,w,h,sceneLeft,sceneRight,sceneTop,sceneBottom,game,now,yaw,pitch,blend,isFlat,
    direction,turnAngle,koi,sprites,letterButtons,pending,gateReady,jumpAt,shiftAt,showUnderside,reducedMotion,fade=1,struck=false,te=0}) {
  const tier=game.level.turningTier;
  const a=yaw;
  const b=pitch;
  const c=Math.cos(a),s=Math.sin(a),p=Math.cos(b),q=Math.sin(b);

  // Fit the projected board and letter row between the two HUD panels.
  const extent=(game.size-1)/2+.53;
  const halfWidth=extent*(Math.abs(c)+Math.abs(s));
  const planeHeight=halfWidth*Math.abs(q);
  const bottom=showUnderside&&pitch<0?-1.55:-.90;
  const yEdges=[bottom,3.35].map(y=>(1.4-y*(1-blend))*p);
  const top=Math.min(...yEdges)-planeHeight-blend*(game.level.letters.length?1.12:0);
  const low=Math.max(...yEdges)+planeHeight;
  const mirrorSpace=game.level.art?.reflection&&c<0?(1-blend)*36:0;
  const spaceTop=sceneTop+mirrorSpace;
  const available=Math.max(32,sceneBottom-spaceTop);
  const scale=Math.min((sceneRight-sceneLeft-18)/(2*halfWidth),available/(low-top));
  const centerX=(sceneLeft+sceneRight)/2;
  const centerY=spaceTop+(available-(top+low)*scale)/2;
  const rowY=centerY+(top+.51)*scale;
  const [leapX,leapZ]=game.level.leap;
  const vx=leapX*c+leapZ*s, vz=leapZ*c-leapX*s;
  const leapArrow=Math.abs(vx)>Math.abs(vz) ? vx>0?'→':'←' : vz>0?'↓':'↑';

  const pivot=(game.size-1)/2;
  function position(x,y,z) {
    if(y!==tier||!turnAngle) return {x,z};
    const dx=x-pivot,dz=z-pivot;
    return {x:pivot+dx*Math.cos(turnAngle)-dz*Math.sin(turnAngle),
      z:pivot+dx*Math.sin(turnAngle)+dz*Math.cos(turnAngle)};
  }

  function project(x,y,z) {
    x-=(game.size-1)/2;y-=1.4;z-=(game.size-1)/2;
    const forward=z*c-x*s,depth=forward*p+y*q;
    const zoom=1;
    return {x:centerX+(x*c+z*s)*scale*zoom,y:centerY+(forward*q-y*p)*scale*zoom,depth,zoom};
  }
  const collapse=blend;
  const yAt=y=>y*(1-collapse);
  const centerYFor=y=>(y-cubeDepth/2)*(1-collapse)+.025*collapse;

  const koiXZ=position(koi.x,koi.y,koi.z);
  const koiCenter=project(koiXZ.x,centerYFor(koi.y),koiXZ.z);
  const queue=[];
  const targets=[];
  let alpha=1;
  let offsetX=0,offsetY=0;
  function face(points,color,edge,hit) {
    const projected=points.map(vertex=>{
      const point=project(...vertex);
      point.x+=offsetX;point.y+=offsetY;
      return point;
    });
    const depth=projected.reduce((sum,p)=>sum+p.depth,0)/projected.length;
    const coversKoi=!isFlat&&!game.state.won&&depth>koiCenter.depth+.32 &&
      insidePolygon(koiCenter.x,koiCenter.y,projected);
    queue.push({depth,alpha:coversKoi?alpha*.25:alpha,hit:{...hit,points:projected},paint(){
      ctx.beginPath();
      projected.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
      ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=1.15;ctx.stroke();
    }});
  }
  function cube(x,y,z,type,angle,hit) {
    const [top,left,front,edge]=materials[type];
    const cLocal=Math.cos(a-angle),sLocal=Math.sin(a-angle);
    const d=y-cubeDepth*(1-blend);
    const point=(dx,dy,dz)=>[
      x+dx*Math.cos(angle)-dz*Math.sin(angle),dy,
      z+dx*Math.sin(angle)+dz*Math.cos(angle)
    ];
    const h=.46;
    if(cLocal*p>.005) face([point(-h,y,h),point(h,y,h),point(h,d,h),point(-h,d,h)],front,edge,hit);
    if(cLocal*p<-.005) face([point(-h,y,-h),point(h,y,-h),point(h,d,-h),point(-h,d,-h)],front,edge,hit);
    if(sLocal*p>.005) face([point(-h,y,-h),point(-h,y,h),point(-h,d,h),point(-h,d,-h)],left,edge,hit);
    if(sLocal*p<-.005) face([point(h,y,-h),point(h,y,h),point(h,d,h),point(h,d,-h)],left,edge,hit);
    if(q<-.001) face([point(-h,d,h),point(h,d,h),point(h,d,-h),point(-h,d,-h)],left,edge,hit);
    if(q>=-.001) face([point(-h,y,-h),point(h,y,-h),point(h,y,h),point(-h,y,h)],top,edge,hit);
  }
  function badge(label,x,y,z,offset=.025,size=1) {
    const point=project(x,y,z);
    queue.push({depth:point.depth+offset,alpha,paint(){
      const radius=scale*.235*point.zoom*size;
      const isLetter=/^[FISHT]$/.test(label);
      if(isLetter) {
        ctx.beginPath();
        ctx.arc(point.x,point.y,radius,0,Math.PI*2);
        ctx.fillStyle='#192033';
        ctx.fill();
      }
      ctx.font=`850 ${radius*1.35}px system-ui`;
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='#fff5d5';
      ctx.fillText(label,point.x,point.y);
    }});
  }
  function sprite(name,x,y,z,size=.95,offset=.09,lift=0) {
    const image=sprites[name], point=project(x,y,z);
    if(!image.complete||!image.naturalWidth) return;
    queue.push({depth:point.depth+offset,alpha,paint(){
      const width=scale*point.zoom*size;
      ctx.drawImage(image,point.x-width*.5,point.y-width*.5-lift,width,width);
    }});
  }
  const assetContext={ctx,project,scale,isFlat,reducedMotion,phase:(now/1600)%1};
  function asset(spec) {
    const pieces=spec.type==='koi'||spec.type==='loong'
      ? VoxelSpriteLibrary.emit(spec,assetContext)
      : VoxelPropLibrary.emit(spec,assetContext);
    if(spec.alphaMul!==undefined) pieces.forEach(p=>{p.alpha*=spec.alphaMul;});
    queue.push(...pieces);
  }
  const {art={}}=game.level;
  function koiAsset(x,y,z,grown,options={}) {
    asset({type:'koi',kind:game.state.shifted?(art.shiftedKoi??2):grown?(art.grownKoi??1):(art.youngKoi??0),x,y,z,...options});
  }
  ctx.clearRect(0,0,w,h);
  const readable=new Map(game.projectedLetters(direction).map(slot=>[slot.letter,slot]));
  const reach=isFlat&&blend>.9&&!game.state.won?new Set(game.reachable().map(r=>r.x+','+r.z)):null;
  for(const [id,tile] of game.state.grid) {
    const [x,y,z]=id.split(',').map(Number);
    if(blend===1&&!tile.letter&&game.visibleTile(x,z)?.y!==y) continue;
    const top=yAt(y);
    const placed=position(x,y,z);
    let material=tile.type;
    if(y===tier && tile.type==='water') material=art.waterMaterial??'middle';
    if(pending && tile.type==='launch') material='water';
    alpha=1;
    if(tile.letter) {
      const button=letterButtons.get(tile.letter);
      const point=project(placed.x,centerYFor(y),placed.z);
      const slot=readable.get(tile.letter);
      if(slot) {
        offsetX=(centerX+(slot.column-pivot)*scale-point.x)*blend;
        offsetY=(rowY-point.y)*blend;
      } else alpha=1-blend;
      button.style.transform=`translate(${point.x+offsetX}px,${point.y+offsetY}px) translate(-50%,-50%)`;
      button.style.visibility=slot||blend<.5?'visible':'hidden';
    }
    if(alpha>.005) cube(placed.x,top,placed.z,material,y===tier?turnAngle:0,{tier:y,x,z});
    offsetX=offsetY=0;
    if(tile.letter) continue;
    if(y===tier && (tile.type==='water'||tile.type==='socket') && !isFlat && blend<.35) {
      const pin=project(placed.x-.29,top+.035,placed.z-.29);
      queue.push({depth:pin.depth+.9,alpha:1,paint(){
        const radius=Math.max(6,scale*.113);
        ctx.beginPath();ctx.arc(pin.x,pin.y,radius,0,Math.PI*2);
        ctx.fillStyle='#153650';ctx.fill();
        ctx.strokeStyle='#ffdc87';ctx.lineWidth=1.2;ctx.stroke();
        ctx.font=`bold ${radius*1.52}px system-ui`;
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillStyle='#ffdc87';ctx.fillText('↻',pin.x,pin.y);
      }});
    }
    const open=game.currentExit(x,y,z,isFlat);
    const flow=open||(game.level.upper&&(tile.type==='water'||tile.type==='launch')&&tile.flow?tile.flow:null);
    if(flow) {
      const [dx,dz]=flow;
      const angle=y===tier?turnAngle:0;
      const fx=dx*Math.cos(angle)-dz*Math.sin(angle);
      const fz=dx*Math.sin(angle)+dz*Math.cos(angle);
      const start=project(placed.x+fx*.09,top+.035,placed.z+fz*.09);
      const tip=project(placed.x+fx*.47,top+.035,placed.z+fz*.47);
      const heading=Math.atan2(tip.y-start.y,tip.x-start.x);
      const head=Math.max(4,scale*.13);
      queue.push({depth:tip.depth+.22,alpha:open?1:.38,paint(){
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(start.x,start.y);ctx.lineTo(tip.x,tip.y);
        ctx.strokeStyle='#1d678a';ctx.lineWidth=Math.max(5,scale*.17);ctx.stroke();
        ctx.setLineDash([Math.max(3,scale*.10),Math.max(2,scale*.08)]);
        ctx.lineDashOffset=reducedMotion?0:-now*.045;
        ctx.strokeStyle='#b8f5ff';ctx.lineWidth=Math.max(2,scale*.055);ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(tip.x,tip.y);
        ctx.lineTo(tip.x-head*Math.cos(heading-.62),tip.y-head*Math.sin(heading-.62));
        ctx.lineTo(tip.x-head*Math.cos(heading+.62),tip.y-head*Math.sin(heading+.62));
        ctx.closePath();ctx.fillStyle='#ddfbff';ctx.fill();
      }});
    }
    if(tile.type==='water' && game.visibleTile(x,z)?.y===y) {
      const surface=project(placed.x,top+.018,placed.z);
      const phase=reducedMotion?0:Math.sin(now*.0018+x+z*.8);
      queue.push({depth:surface.depth+.02,alpha:.40,paint(){
        const length=scale*(.13+.025*phase);
        const cx=surface.x+scale*.04*phase;
        ctx.beginPath();ctx.moveTo(cx-length,surface.y);
        ctx.quadraticCurveTo(cx,surface.y-scale*.045,cx+length,surface.y);
        ctx.strokeStyle='#c2fbfa';ctx.lineWidth=1;ctx.stroke();
      }});
    }
    if(tile.type==='socket') asset({type:'clawSocket',x:placed.x,y:top+.035,z:placed.z,sizeMul:.90,alpha:pending?1:.64});
    if(tile.fitted) asset({type:'claw',variant:'broken',x:placed.x,y:top+.03,z:placed.z,sizeMul:.60,alpha:.85,depthBias:.1});
    if(tile.type==='launch'&&!pending) badge(leapArrow,x,top+.045,z,.15);
    if(isFlat&&blend>.9&&tile.type==='launch'&&game.level.upper) {
      const A=project(x,top,z),B=project(game.level.gate.x,yAt(game.level.gate.y),game.level.gate.z);
      queue.push({depth:A.depth+.2,alpha:game.state.opened?.95:.4,paint(){
        ctx.save();ctx.setLineDash([6,6]);ctx.strokeStyle='#ffd482';ctx.lineWidth=2.5;
        ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.quadraticCurveTo((A.x+B.x)/2,(A.y+B.y)/2-scale*.8,B.x,B.y);ctx.stroke();ctx.restore();
      }});
    }
    if(tile.type==='gate') {
      if(gateReady) {
        const point=project(x,centerYFor(y),z);
        queue.push({depth:point.depth+.54,alpha:.85,paint(){
          const glow=ctx.createRadialGradient(point.x,point.y,0,point.x,point.y,scale*.78);
          glow.addColorStop(0,'#ffcb6e');glow.addColorStop(1,'#ffcb6e00');
          ctx.fillStyle=glow;ctx.fillRect(point.x-scale,point.y-scale,scale*2,scale*2);
        }});
      }
      asset({type:'gate',x,y:centerYFor(y),z,ready:gateReady,sizeMul:1.08,depthBias:.56});
    }
    if(isFlat&&game.visibleTile(x,z)?.y===y) {
      const point=project(placed.x,top,placed.z);
      const points=[[-.46,-.46],[.46,-.46],[.46,.46],[-.46,.46]].map(([dx,dz])=>project(placed.x+dx,top,placed.z+dz));
      const hitPoints=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([dx,dz])=>project(x+dx,top,z+dz));
      targets.push({x,z,points:hitPoints,depth:point.depth});
      if(blend>.95 && game.projectedWater(x,z)) {
        for(const [dx,dz] of [[1,0],[0,1]]) {
          const neighbor=game.projectedWater(x+dx,z+dz);
          if(!neighbor) continue;
          if(!game.allowsExit(x,y,z,dx,dz)&&!game.allowsExit(neighbor.x,neighbor.y,neighbor.z,-dx,-dz)) continue;
          const start=project(x+.43*dx,top,z+.43*dz);
          const end=project(x+.57*dx,top,z+.57*dz);
          queue.push({depth:point.depth+.10,alpha:.95,paint(){
            ctx.beginPath();ctx.moveTo(start.x,start.y);ctx.lineTo(end.x,end.y);
            ctx.strokeStyle='#89dce6';ctx.lineWidth=Math.max(2,scale*.15);ctx.stroke();
          }});
        }
      }
      if(reach?.has(x+','+z)&&!pending&&tile.type!=='gate') {
        const gold=tile.type==='launch';
        queue.push({depth:point.depth+.05,alpha:.9,paint(){
          ctx.beginPath();
          points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
          ctx.closePath();
          ctx.fillStyle=gold?'#ffd48238':'#5ce1e62e';ctx.fill();
          ctx.strokeStyle=gold?'#ffd482':'#5ce1e6aa';ctx.lineWidth=1.5;ctx.stroke();
        }});
      }
      const boarding=game.level.fitTile&&game.state.fitted&&!game.state.won&&!pending&&!gateReady &&
        game.state.koi.y!==tier&&tile.type==='water'&&y===tier&&!!game.route(x,z);
      const ledge=game.level.fitTile&&tile.type==='launch'&&gateReady;
      if((boarding||ledge)&&blend>.9) {
        queue.push({depth:point.depth+.07,alpha:.94,paint(){
          ctx.beginPath();
          points.forEach((corner,index)=>index?ctx.lineTo(corner.x,corner.y):ctx.moveTo(corner.x,corner.y));
          ctx.closePath();
          ctx.fillStyle=ledge?'#dca74148':'#187eaa50';ctx.fill();
          ctx.strokeStyle=ledge?'#ffd482':'#98ebff';ctx.lineWidth=2;ctx.stroke();
        }});
      }
      if(pending&&blend>.9&&game.landing(x,z)) {
        queue.push({depth:point.depth+.06,alpha:.86,paint(){
          ctx.beginPath();
          points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
          ctx.closePath();
          ctx.fillStyle='#ffcd5b38';ctx.strokeStyle='#ffdd8f';ctx.lineWidth=2;
          ctx.fill();ctx.stroke();
        }});
      }
    }
  }
  const {fish,eaten}=game.state;
  const grown=eaten||game.level.startsGrown;
  if(game.state.won) {
    const {launch,gate}=game.level;
    const t=reducedMotion?1:Math.min(1,(now-jumpAt)/510);
    const y=centerYFor(launch.y+(gate.y-launch.y)*t);
    const arc=Math.sin(t*Math.PI);
    if(!struck&&(t<1||!game.level.upper)) koiAsset(launch.x+(gate.x-launch.x)*t,y,launch.z+(gate.z-launch.z)*t,true,
      {sizeMul:1.05+arc*.22,depthBias:1.2,lift:arc*scale*.85});
    else if(!struck) asset({type:'loong',state:4,x:gate.x,y:centerYFor(gate.y)+.25,z:gate.z,sizeMul:.8,depthBias:1.2,lift:reducedMotion?0:Math.sin(now*.003)*4});
  } else {
    koiAsset(koiXZ.x,centerYFor(koi.y),koiXZ.z,grown,{sizeMul:grown?.97:.87,depthBias:.38});
  }
  for(const minnow of fish) {
    const placed=position(minnow.x,minnow.y,minnow.z);
    if(isFlat) {
      const point=project(placed.x,centerYFor(minnow.y),placed.z);
      queue.push({depth:point.depth+.4,alpha:.85,paint(){
        const pulse=reducedMotion?0:(1+Math.sin(now*.004))*.035;
        ctx.beginPath();
        ctx.ellipse(point.x,point.y+scale*.08,scale*(.37+pulse),scale*(.22+pulse),0,0,Math.PI*2);
        ctx.strokeStyle='#ffde81';ctx.lineWidth=2;ctx.stroke();
      }});
    }
    sprite('goldFish',placed.x,centerYFor(minnow.y),placed.z,.68,.38);
  }
  for(const decoration of art.props??[]) {
    if(decoration.hideFlat&&isFlat) continue;
    const {x,y,z}=decoration;
    const pos=position(x,y,z);
    if(decoration.type==='torrent') {
      const torrentAlpha = game.level.fitTile && !game.state.fitted ? 0.35 : 0.95;
      asset({...decoration,...pos,y:centerYFor(y),alpha:torrentAlpha});
    } else {
      asset({...decoration,...pos,y:centerYFor(y),alphaMul:decoration.type==='pearl'&&struck?Math.max(.15,1-(te-1)*.5):1});
    }
  }
  if(art.reflection) {
    const {x,y,z,width,length,state,shiftedState}=art.reflection;
    const corners=[
      project(x+width/2,yAt(y),z+length/2),project(x-width/2,yAt(y),z+length/2),
      project(x-width/2,yAt(y),z-length/2),project(x+width/2,yAt(y),z-length/2)
    ];
    const visibility=Math.max(0,Math.min(1,(Math.abs(c)-.08)/.55));
    const rearInset=Math.max(0,Math.min(1,(-c-.55)/.3))*(1-blend);
    function mirrorPanel(points,depth,opacity) {
      if(opacity<.001) return;
      const [origin,right,,down]=points;
      queue.push({depth,alpha:opacity,paint(){
        ctx.save();
        ctx.beginPath();
        points.forEach((point,index)=>index?ctx.lineTo(point.x,point.y):ctx.moveTo(point.x,point.y));
        ctx.closePath();
        ctx.fillStyle='#15394b';
        ctx.fill();
        ctx.strokeStyle='#7ed6e0';
        ctx.lineWidth=1.5;
        ctx.stroke();
        ctx.clip();
        ctx.transform(right.x-origin.x,right.y-origin.y,down.x-origin.x,down.y-origin.y,origin.x,origin.y);
        ctx.fillStyle='#225269';
        ctx.fillRect(.025,.075,.95,.85);
        if(visibility>.001) {
          const image=VoxelSpriteLibrary.renderLoongOffscreen(game.state.shifted?shiftedState:state,
            reducedMotion?1:.6+.4*Math.sin(assetContext.phase*Math.PI*2));
          ctx.imageSmoothingEnabled=false;
          ctx.globalAlpha=opacity*visibility*.76;
          if(c>0) {
            ctx.translate(1,0);
            ctx.scale(-1,1);
          }
          ctx.drawImage(image,.055,.10,.89,.8);
        }
        ctx.restore();
      }});
    }
    mirrorPanel(corners,project(x,yAt(y),z).depth+.055,1-rearInset);
    if(rearInset>.001) {
      const halfWidth=width*scale/2;
      const top=sceneTop+6;
      const bottom=top+scale*.65;
      mirrorPanel([
        {x:centerX-halfWidth,y:top},{x:centerX+halfWidth,y:top},
        {x:centerX+halfWidth,y:bottom},{x:centerX-halfWidth,y:bottom}
      ],Infinity,rearInset);
    }
  }
  if(showUnderside && art.underside && !isFlat && pitch<-.55) {
    const st=game.state, jade=st.struck&&te>1.5;
    const ash=st.won&&!st.struck?Math.max(0,1-(now-jumpAt-700)/2500):jade?Math.max(.4,1-(te-1.5)*.3):1;
    asset({...art.underside,state:jade?3:art.underside.state,alphaMul:ash,drained:!!eaten});
    if(art.beam&&ash>0&&(!st.struck||te<1.2)) {
      const A=project(...art.beam.from),B=project(...art.beam.to);
      A.x-=scale*1.75*(art.underside.sizeMul??1);
      const cut=st.struck?Math.min(1,te/1.2):0;
      queue.push({depth:A.depth+.2,alpha:ash,paint(){
        ctx.save();ctx.lineCap='round';ctx.shadowColor='#ffcf5c';ctx.shadowBlur=14;
        ctx.strokeStyle='#ffd45c';ctx.lineWidth=Math.max(4,scale*.14);
        ctx.setLineDash([scale*.3,scale*.12]);ctx.lineDashOffset=-now*.05*(st.struck?-1:1);
        ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(A.x+(B.x-A.x)*(1-cut*.7),A.y+(B.y-A.y)*(1-cut*.7));ctx.stroke();
        ctx.restore();
      }});
    }
  }
  if(art.growthProp && now-shiftAt<1150) {
    const progress=reducedMotion?1:Math.min(1,(now-shiftAt)/1150);
    asset({...art.growthProp,x:koiXZ.x,y:centerYFor(koi.y)+.65*(1-progress),z:koiXZ.z,
      lift:scale*.5*(1-progress),alpha:1-progress*.55});
  }
  targets.sort((a,b)=>a.depth-b.depth);
  queue.sort((a,b)=>a.depth-b.depth);
  const blockFaces=isFlat?[]:queue.filter(item=>item.hit).map(item=>item.hit);
  queue.forEach(item=>{
    ctx.globalAlpha=item.alpha*fade;
    item.paint();
  });
  ctx.globalAlpha=1;
  return {targets,blockFaces};
}

function drawVoxelEnding(ctx,w,h,now,te,fade,reducedMotion) {
  if(te>1.5&&fade>0) {
    const u=Math.min(w,h)*.09;
    ctx.save();ctx.globalAlpha=Math.min(1,(te-1.5)/1.2)*fade;ctx.strokeStyle='#ffe9a8';ctx.lineWidth=2.5;
    for(const line of [[[-5,-.5],[-2,-.2],[0,.6],[2.5,.2],[5,1.2]],[[-.8,-4],[-.2,-1.5],[.7,0],[0,1.8],[.5,4]]]) {
      ctx.beginPath();line.forEach(([a,b],i)=>i?ctx.lineTo(w/2+a*u,h*.5+b*u):ctx.moveTo(w/2+a*u,h*.5+b*u));ctx.stroke();
    }
    ctx.restore();
  }
  if(te>5) {
    const t=te-5,S=Math.min(w*.125,h*.16),bx=Math.min(w*.38,w*.22+t*w*.03),by=h*.5+(reducedMotion?0:Math.sin(t*1.6)*h*.03);
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.drawImage(VoxelSpriteLibrary.renderKoiOffscreen(3,1),bx+S*2,by+S*.2,S,S);
    ctx.scale(-1,1);
    ctx.drawImage(VoxelSpriteLibrary.renderLoongOffscreen(3,reducedMotion?1:.6+.4*Math.sin(now/1600*6.28)),-(bx+S*4.5),by-S*1.1,S*5,S);
    ctx.restore();
  }
}
