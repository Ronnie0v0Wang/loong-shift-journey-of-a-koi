function createLowerGate(level) {
  const key = (x,z) => `${x},${z}`;
  const water = new Map(level.water.map(([x,z,y]) => [key(x,z), y]));
  let state;
  function reset() {
    state = {
      letters:level.letters.map(letter => ({...letter})),
      koi:[...level.koi], turns:[0,0,0,0], forged:false, grown:false, won:false
    };
  }
  function projectWord() {
    const visible = new Map();
    for (const letter of state.letters) {
      const position = key(letter.x,letter.z);
      if ((visible.get(position)?.y ?? -1) < letter.y) visible.set(position,letter);
    }
    return visible;
  }
  function shutter() {
    if (state.forged) return false;
    const visible = projectWord();
    for (let z=0; z<level.size; z++) {
      const line = Array.from({length:level.size}, (_,x) => visible.get(key(x,z))?.glyph ?? ' ').join('');
      if (line === 'FISH') {
        state.forged = true;
        return true;
      }
    }
    return false;
  }
  function rotate(tier,direction) {
    if (state.won || ![1,2,3].includes(tier)) return 'invalid';
    if (tier===1 && level.rocks.some(([x,z]) => key(x,z)===key(...level.socket))) return 'locked';
    for (const letter of state.letters) {
      if (letter.y!==tier) continue;
      const {x,z} = letter;
      [letter.x,letter.z] = direction>0 ? [level.size-1-z,x] : [z,level.size-1-x];
    }
    state.turns[tier] = (state.turns[tier]+direction+4)%4;
    return 'turned';
  }
  function swim(dx,dz) {
    if (state.won) return 'won';
    const [x,z] = state.koi;
    if (key(x,z)===key(...level.launch) && key(dx,dz)===key(...level.leapDirection)) {
      if (!state.grown) return 'weak';
      state.koi = level.gate.slice(0,2);
      state.won = true;
      return 'leap';
    }
    const destination = key(x+dx,z+dz);
    if (!water.has(destination)) return 'gap';
    if (level.rocks.some(piece=>key(...piece)===destination) ||
        level.lotus.some(piece=>key(...piece)===destination)) return 'blocked';
    state.koi = [x+dx,z+dz];
    if (state.forged && !state.grown && destination===key(...level.fish)) {
      state.grown = true;
      return 'ate';
    }
    return 'swam';
  }
  reset();
  return {
    get state() { return state; },
    height: (x,z) => water.get(key(x,z)),
    projectWord, shutter, rotate, swim, reset
  };
}
