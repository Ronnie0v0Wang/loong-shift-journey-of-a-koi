function createVoxelPond(level) {
  const {size, turningTier}=level;
  const key=(x,y,z)=>`${x},${y},${z}`;
  const same=(a,b)=>a.x===b.x && a.y===b.y && a.z===b.z;
  const waterTypes=new Set(['water','launch']);
  const directions=[[1,0],[-1,0],[0,1],[0,-1]];
  let state;
  function reset() {
    const grid=new Map();
    for(let x=0;x<size;x++) for(let z=0;z<size;z++) grid.set(key(x,0,z),{type:'base'});
    for(const [x,y,z,type,flow] of level.fixedTiles) grid.set(key(x,y,z),{type,flow});
    for(const [x,y,z,letter] of level.letters) grid.set(key(x,y,z),{type:'letter',letter});
    if(level.fitTile) {
      const [x,y,z,flow]=level.fitTile;
      grid.set(key(x,y,z),{type:'socket',flow});
    }
    state={grid,koi:{...level.start},fish:[],eaten:0,forged:false,shifted:false,fitted:false,won:false,seen:false,armed:false,struck:false,opened:false};
  }
  const inRange=n=>Number.isInteger(n) && n>=0 && n<size;
  function surface(x,z) {
    for(let y=3;y>=0;y--) {
      const tile=state.grid.get(key(x,y,z));
      if(tile && tile.type!=='letter') return {...tile,x,y,z};
    }
    return null;
  }
  function projectedWater(x,z) {
    const tile=surface(x,z);
    return waterTypes.has(tile?.type)?tile:null;
  }
  function canSwim() {
    return !!projectedWater(state.koi.x,state.koi.z);
  }
  function nextWater(x,z,fromY,projection) {
    if(!inRange(x)||!inRange(z)) return null;
    if(projection) return projectedWater(x,z);
    const tile=state.grid.get(key(x,fromY,z));
    return waterTypes.has(tile?.type)?{...tile,y:fromY}:null;
  }

  function projectedLetters(direction) {
    const axes=[
      (x,z)=>[x,z], (x,z)=>[size-1-z,x],
      (x,z)=>[size-1-x,size-1-z], (x,z)=>[z,size-1-x]
    ];
    const project=axes[((direction%4)+4)%4];
    const slots=new Map();
    for(const [id,tile] of state.grid) {
      if(!tile.letter) continue;
      const [x,y,z]=id.split(',').map(Number);
      const letter=tile.letter;
      const [column,depth]=project(x,z);
      const previous=slots.get(column);
      if(!previous||depth>previous.depth) slots.set(column,{x,y,z,letter,column,depth});
    }
    return [...slots.values()].sort((a,b)=>a.column-b.column);
  }
  function reads(direction,word,first) {
    const slots=projectedLetters(direction);
    return [...word].every((letter,index)=>slots.some(slot=>
      slot.column===first+index && slot.letter===letter));
  }
  function allowsExit(x,y,z,dx,dz,projection=true) {
    const source=projection?surface(x,z):state.grid.get(key(x,y,z));
    return !source?.flow || (dx===source.flow[0] && dz===source.flow[1]);
  }
  function currentExit(x,y,z,projection) {
    const source=projection?projectedWater(x,z):state.grid.get(key(x,y,z));
    if(!source?.flow||!waterTypes.has(source.type)) return null;
    const [dx,dz]=source.flow;
    return nextWater(x+dx,z+dz,y,projection)?source.flow:null;
  }
  function route(tx,tz) {
    if(!canSwim() || !inRange(tx) || !inRange(tz)) return null;
    if(tx===level.gate.x && tz===level.gate.z && same(state.koi,level.launch)) return [level.leap];
    const {x,y,z}=state.koi;
    const queue=[[x,y,z,[]]], seen=new Set([key(x,y,z)]);
    for(const [sx,sy,sz,path] of queue) {
      if(sx===tx && sz===tz) return path;
      for(const [dx,dz] of directions) {
        if(!allowsExit(sx,sy,sz,dx,dz,true)) continue;
        const nx=sx+dx,nz=sz+dz;
        const tile=nextWater(nx,nz,sy,true);
        if(!tile) continue;
        const id=key(nx,tile.y,nz);
        if(seen.has(id)) continue;
        seen.add(id);
        queue.push([nx,tile.y,nz,[...path,[dx,dz]]]);
      }
    }
    return null;
  }
  function reachable() {
    if(!canSwim()) return [];
    const {x,y,z}=state.koi, seen=new Map([[key(x,y,z),{x,z}]]), queue=[[x,y,z]];
    for(const [sx,sy,sz] of queue) for(const [dx,dz] of directions) {
      if(!allowsExit(sx,sy,sz,dx,dz,true)) continue;
      const nx=sx+dx,nz=sz+dz,tile=nextWater(nx,nz,sy,true);
      if(!tile||seen.has(key(nx,tile.y,nz))) continue;
      seen.set(key(nx,tile.y,nz),{x:nx,z:nz});
      queue.push([nx,tile.y,nz]);
    }
    return [...seen.values()];
  }
  function landing(x,z) {
    const tile=surface(x,z);
    if(level.fitTile) return !state.fitted&&!state.won&&tile?.type==='socket'?tile:null;
    if(!state.won && tile?.type==='water' && tile.y===turningTier &&
        !state.fish.some(fish=>same(fish,tile)) &&
        (state.koi.x!==x||state.koi.z!==z) && route(x,z)) return tile;
    return null;
  }
  function forge(direction,first,x,z) {
    if(!reads(direction,level.word??'FISH',first)) return false;
    if(level.wordDirection!==undefined && ((direction%4)+4)%4!==level.wordDirection) return false;
    const tile=landing(x,z);
    if(!tile) return false;
    state.forged=true;
    if(level.fitTile) {
      state.fitted=true;
      state.grid.set(key(tile.x,tile.y,tile.z),{type:'water',flow:tile.flow,fitted:true});
      return true;
    }
    state.fish.push({x,y:tile.y,z,gold:true});
    return true;
  }
  function rotateTier(y,turn) {
    if(y!==turningTier || state.won || Math.abs(turn)!==1) return false;
    function turnPosition(piece) {
      const {x,z}=piece;
      return {...piece,x:turn>0 ? size-1-z : z,z:turn>0 ? x : size-1-x};
    }
    const grid=new Map();
    for(const [id,tile] of state.grid) {
      const [x,tier,z]=id.split(',').map(Number);
      if(tier===y) {
        const next=turnPosition({x,z});
        const flow=tile.flow;
        grid.set(key(next.x,tier,next.z),flow ? {
          ...tile,flow:turn>0?[-flow[1],flow[0]]:[flow[1],-flow[0]]
        } : tile);
      } else {
        grid.set(id,tile);
      }
    }
    state.grid=grid;
    if(state.koi.y===y) state.koi=turnPosition(state.koi);
    state.fish=state.fish.map(fish=>fish.y===y ? turnPosition(fish) : fish);
    return true;
  }
  function revealAncestor() {
    if(!level.upper||state.won||state.seen) return false;
    state.seen=true;
    return true;
  }
  function castUpperWord(direction,word,first,canInvestigate) {
    const rule=level.words?.find(entry=>entry.w===word);
    if(!rule||state.won||state.armed) return null;
    if(((direction%4)+4)%4!==rule.dir||!reads(direction,word,first)) return 'wrong-face';
    if(word==='SHIFT') {
      if(state.opened) return 'already-open';
      state.opened=true;
      return 'opened';
    }
    if(!canInvestigate) return 'return-first';
    if(!state.seen) return 'look-beneath';
    state.armed=true;
    return 'armed';
  }
  function strikeBeam() {
    if(!level.upper||!state.armed||state.won) return false;
    state.struck=true;
    state.won=true;
    return true;
  }
  function step(dx,dz,{ projection=true }={}) {
    if(state.won) return 'won';
    if(!Number.isInteger(dx)||!Number.isInteger(dz)||Math.abs(dx)+Math.abs(dz)!==1) return 'invalid';
    if(projection&&!canSwim()) return 'covered';
    const {x,y,z}=state.koi;
    if(same(state.koi,level.launch) && dx===level.leap[0] && dz===level.leap[1]) {
      if(level.fitTile&&!state.fitted) return 'unfitted';
      if(level.sealed&&!state.opened) return 'sealed';
      if(!state.eaten&&!level.startsGrown) return 'weak';
      state.koi={...level.gate};
      state.won=true;
      return 'victory';
    }
    if(!allowsExit(x,y,z,dx,dz,projection)) return 'against-current';
    const tx=x+dx,tz=z+dz;
    if(!inRange(tx)||!inRange(tz)) return 'edge';
    const tile=nextWater(tx,tz,y,projection);
    if(!tile) return projection?'blocked':'depth-blocked';
    state.koi={x:tx,y:tile.y,z:tz};
    const i=state.fish.findIndex(f=>same(f,state.koi));
    if(i<0) return 'swam';
    state.fish.splice(i,1);
    state.eaten++;
    return 'ate';
  }
  reset();
  return { size, level, get state(){return state;}, reachable, reset, revealAncestor, castUpperWord, strikeBeam, visibleTile:surface, projectedWater, currentExit, allowsExit, canSwim, projectedLetters, reads, landing, forge, rotateTier, step, route };
}
