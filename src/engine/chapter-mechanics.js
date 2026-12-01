const StageMechanics = (() => {
  function shelteredLanding({ rockBed, outlet }) {
    const sheltered = board => {
      const { r, c } = GridMathModule.parseKey(rockBed);
      return board[r]?.[c]?.entity?.type === 'boulder';
    };
    return {
      rockBed, outlet, sheltered,
      blocksLanding: (board, r, c) => GridMathModule.keyOf(r, c) === outlet && !sheltered(board)
    };
  }

  function oneSeatGate({ entrance, from, direction, snakeExit, pearlExit }) {
    return {
      gateExits: { snake: snakeExit, pearl: pearlExit },
      isGateApproach: (r, c, nr, nc, dir) => dir === direction &&
        GridMathModule.keyOf(r, c) === from && GridMathModule.keyOf(nr, nc) === entrance
    };
  }

  function winterVortex({ landing, socket }) {
    const canMoveSundial = board => board.flat().some(tile => tile.entity?.type === 'sundial' && !tile.dome);
    return {
      allowDragonPearl: true,
      dragonInkOffering: true,
      canMoveSundial,
      vortexLanding: landing,
      vortexSocket: socket,
      vortexReady(board) {
        const [r, c] = landing;
        return !!board[r]?.[c]?.entity?.dragon && canMoveSundial(board) &&
          !board.flat().some(tile => ['jar', 'paint'].includes(tile.entity?.type));
      }
    };
  }

  function seasonArray({ gate }) {
    return {
      stitchArray: true,
      stitchGate: gate,
      canMoveSundial: (_board, stitched) => stitched,
      shiftSelection: unfoldGate
    };
  }

  function unfoldGate(next, selectedKeys, dirVec, context) {
    const cols = next[0].length;
    const events = [];
    const selectedGate = selectedKeys.map(GridMathModule.parseKey).find(({ r, c }) => next[r]?.[c]?.entity?.type === 'gate');
    if (selectedGate) {
      if (!context.stitched || !['L', 'R'].includes(dirVec.key)) {
        return { board: next, moved: false, nextSelected: selectedKeys, events, blockReason: 'The Gate can unfold sideways only after all four seasons are stitched.' };
      }
      const { r, c } = selectedGate;
      if (c <= 0 || c >= cols - 1) return { board: next, moved: false, nextSelected: selectedKeys, events, blockReason: 'The Gate needs one cell of room on both sides.' };
      const dragon = next.flat().find(tile => tile.entity?.type === 'koi' && tile.entity.dragon)?.entity;
      const snake = next.flat().find(tile => tile.entity?.type === 'snake')?.entity;
      const newcomer = next.flat().find(tile => tile.entity?.type === 'koi' && !tile.entity.dragon)?.entity;
      if (!dragon || !snake || !newcomer) return { board: next, moved: false, nextSelected: selectedKeys, events, blockReason: 'The Gate needs the Dragon, the Snake, and the new Koi.' };
      for (const row of next) for (const tile of row) if (tile.entity === dragon || tile.entity === snake || tile.entity === newcomer || tile.entity?.type === 'gate') tile.entity = null;
      next[r][c - 1].entity = dragon;
      next[r][c].entity = snake;
      next[r][c + 1].entity = newcomer;
      for (let cc = c - 1; cc <= c + 1; cc++) next[r][cc].terrain = 'gate';
      events.push({ type: 'GATE_UNFOLDED', r, c, slots: [GridMathModule.keyOf(r,c-1), GridMathModule.keyOf(r,c), GridMathModule.keyOf(r,c+1)] });
      return { board: next, moved: true, nextSelected: [GridMathModule.keyOf(r,c-1), GridMathModule.keyOf(r,c), GridMathModule.keyOf(r,c+1)], events, blockReason: '' };
    }
    return null;
  }

  return { shelteredLanding, oneSeatGate, winterVortex, seasonArray };
})();
