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
  base:   ['#24324e','#111a32','#192541','#354469'],
  water:  waterMaterial,
  middle: ['#38bca182','#10796caa','#168a83aa','#9aeee0'],
  launch: ['#659fbb99','#396590aa','#47819eaa','#ffdd8f'],
  gate:   ['#449785','#18483f','#276d5e','#9aedd3'],
  letter: ['#ffd477','#ae6e24','#d7973f','#ffeab1']
};
const cubeDepth=.90;
function drawVoxelPond({ctx,w,h,sceneTop,sceneBottom,game,now,yaw,pitch,blend,isFlat,
    direction,turnAngle,koi,sprites,letterButtons,pending,gateReady,jumpAt,reducedMotion}) {
  const tier=game.level.turningTier;
  const a=yaw;
  const b=pitch;
  const c=Math.cos(a),s=Math.sin(a),p=Math.cos(b),q=Math.sin(b);

  const available=Math.max(120,sceneBottom-sceneTop);
  const scale=Math.min(w*.134,available*.126);
  const centerX=w*.50;
  const centerY=sceneTop+available*.57;
  const rowY=Math.max(sceneTop+scale*.48,centerY-scale*3);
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
    // A near wall becomes translucent where it would hide the swimming koi.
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
    face([point(-h,y,-h),point(h,y,-h),point(h,y,h),point(-h,y,h)],top,edge,hit);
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
  ctx.clearRect(0,0,w,h);
  const readable=new Map(game.projectedLetters(direction).map(slot=>[slot.letter,slot]));
  for(const [id,tile] of game.state.grid) {
    const [x,y,z]=id.split(',').map(Number);
    if(blend===1&&!tile.letter&&game.visibleTile(x,z)?.y!==y) continue;
    const top=yAt(y);
    const placed=position(x,y,z);
    let material=tile.type;
    if(y===tier && tile.type==='water') material='middle';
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
    if(tile.flow) {
      const [dx,dz]=tile.flow;
      const fx=dx*Math.cos(turnAngle)-dz*Math.sin(turnAngle);
      const fz=dx*Math.sin(turnAngle)+dz*Math.cos(turnAngle);
      const right=fx*c+fz*s, down=fz*c-fx*s;
      const arrow=Math.abs(right)>Math.abs(down)?right>0?'→':'←':down>0?'↓':'↑';
      badge(arrow,placed.x,top+.035,placed.z,.18,1.8);
    }
    if(material==='middle' && !tile.flow && blend<.3) {
      badge('↻',placed.x,centerYFor(y)+.18,placed.z,.8,1.35);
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
    if(tile.type==='launch'&&!pending) badge(leapArrow,x,top+.045,z,.15);
    if(tile.type==='gate') {
      if(gateReady) {
        const point=project(x,centerYFor(y),z);
        queue.push({depth:point.depth+.54,alpha:.85,paint(){
          const glow=ctx.createRadialGradient(point.x,point.y,0,point.x,point.y,scale*.78);
          glow.addColorStop(0,'#ffcb6e');glow.addColorStop(1,'#ffcb6e00');
          ctx.fillStyle=glow;ctx.fillRect(point.x-scale,point.y-scale,scale*2,scale*2);
        }});
      }
      sprite('gate',x,centerYFor(y),z,1.08,.56);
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
  alpha=1;
  if(game.state.won) {
    const {launch,gate}=game.level;
    const t=reducedMotion?1:Math.min(1,(now-jumpAt)/510);
    const y=centerYFor(launch.y+(gate.y-launch.y)*t);
    sprite('grown',launch.x+(gate.x-launch.x)*t,y,launch.z+(gate.z-launch.z)*t,1.05+Math.sin(t*Math.PI)*.22,1.2,Math.sin(t*Math.PI)*scale*.85);
  } else {
    alpha=1;
    sprite(grown?'grown':'koi',koiXZ.x,centerYFor(koi.y),koiXZ.z,grown?.97:.87,.38);
  }
  for(const minnow of fish) {
    alpha=1;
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
  targets.sort((a,b)=>a.depth-b.depth);
  queue.sort((a,b)=>a.depth-b.depth);
  const blockFaces=isFlat?[]:queue.filter(item=>item.hit).map(item=>item.hit);
  queue.forEach(item=>{
    ctx.globalAlpha=item.alpha;
    item.paint();
  });
  ctx.globalAlpha=1;
  return {targets,blockFaces};
}
