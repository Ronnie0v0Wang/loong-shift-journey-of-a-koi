const GridMathModule = (() => {
  function cloneBoard(board) {
    return board.map((row) =>
      row.map((cell) => ({
        terrain: cell.terrain,
        dome: cell.dome || null,
        entity: cell.entity ? { ...cell.entity } : null
      }))
    );
  }

  function keyOf(r, c) {
    return `${r},${c}`;
  }

  function parseKey(k) {
    const [r, c] = k.split(',').map(Number);
    return { r, c };
  }

  function canDropBait(board, r, c, mechanics) {
    const tile = board[r]?.[c];
    return tile?.terrain === 'water' && !tile.dome && !tile.entity &&
      !mechanics.blocksLanding?.(board, r, c);
  }

  function shiftCells(board, selectedKeys, dirVec, context) {
    const next = cloneBoard(board);
    const rows = next.length;
    const cols = next[0].length;
    const nextSelected = new Set(selectedKeys);
    const events = [];
    let movedAny = false;
    let blockReason = '';

    const specialShift = context.mechanics.shiftSelection?.(next, selectedKeys, dirVec, context);
    if (specialShift) return specialShift;

    // Sort cells in sweep order so multi-cell selections push cleanly without self-colliding
    const coords = selectedKeys.map(parseKey).sort((a, b) => {
      if (dirVec.dx > 0) return b.c - a.c;
      if (dirVec.dx < 0) return a.c - b.c;
      if (dirVec.dy > 0) return b.r - a.r;
      if (dirVec.dy < 0) return a.r - b.r;
      return 0;
    });

    for (const { r, c } of coords) {
      const cell = next[r][c];
      if (!cell?.entity) {
        if (cell?.terrain === 'vortex') {
          blockReason = 'The Vortex stays in place. Select the Sundial and move it into the ring.';
        }
        continue;
      }

      if (cell.dome) {
        blockReason = 'Sealed by Spirit Dome! Spell S H I T F on top to shatter it.';
        continue;
      }

      // A Sundial uses the four ordinary SHIFT directions as its needle controls.
      // This keeps the pointer puzzle playable without a separate rotation action.
      if (cell.entity.type === 'sundial') {
        const facingByDir = { R: 'E', D: 'S', L: 'W', U: 'N' };
        if (cell.terrain === 'vortex') {
          if (context.winterPassageOpen) {
            blockReason = 'The passage is open. Tap 1000Y to continue.';
            continue;
          }
          if (cell.entity.facing === facingByDir[dirVec.key]) {
            blockReason = 'The needle already points that way. Look for the notch on the ring.';
            continue;
          }
          cell.entity.facing = facingByDir[dirVec.key];
          // Inside a Vortex, directional SHIFT aims the needle without moving the Sundial.
          movedAny = true;
          events.push({ type: 'VORTEX_SUNDIAL_AIMED', facing: cell.entity.facing, r, c });
          continue;
        }
        if (!context.allowSundialMove) {
          cell.entity.facing = facingByDir[dirVec.key];
          movedAny = true;
          events.push({ type: 'SUNDIAL_AIMED', facing: cell.entity.facing, r, c });
          continue;
        }
      }
      if (cell.entity.type === 'koi') {
        cell.entity.dir = dirVec.key;
      }

      const rawNr = r + dirVec.dy;
      const rawNc = c + dirVec.dx;
      // Preserve toroidal SHIFT, but never let the Koi bypass a Rapid Current
      // by wrapping across an edge. In calm ponds, edge-cycling remains valid.
      if (cell.entity.type === 'koi' && (rawNr < 0 || rawNr >= rows || rawNc < 0 || rawNc >= cols)) {
        const wrapsVertically = rawNr < 0 || rawNr >= rows;
        const hasSkippedRapid = wrapsVertically
          ? next.some((row, rr) => rr !== r && row[c]?.terrain === 'rapid')
          : next[r].some((tile, cc) => cc !== c && tile.terrain === 'rapid');
        if (hasSkippedRapid && (context.bpm || 84) < 132) {
          blockReason = 'Rapid Current bypass blocked! Raise TEMPO SHIFT to 132+ BPM first.';
          continue;
        }
      }
      const nr = (rawNr + rows) % rows;
      const nc = (rawNc + cols) % cols;
      const targetCell = next[nr][nc];
      if (targetCell.terrain === 'void') {
        blockReason = 'There is no tile in that direction.';
        continue;
      }
      if (targetCell.terrain === 'vortex') {
        if (cell.entity.type === 'sundial' && targetCell.entity) {
          blockReason = 'Move the piece off the ring before docking the Sundial.';
          continue;
        }
        if (cell.entity.type !== 'sundial' && targetCell.entity?.type !== 'sundial') {
          blockReason = 'The fixed ring is a socket for the Sundial.';
          continue;
        }
      }

      if (cell.entity.type === 'koi' && context.mechanics.blocksLanding?.(next, nr, nc)) {
        blockReason = 'The current sweeps the koi back. Set the boulder in the marked bed to calm the landing.';
        continue;
      }

      // Rapid Current is a swimming hazard for the Koi only. The Sundial is
      // a carried/shifted mechanism, not a swimmer, so it may cross at any BPM.
      if (cell.entity.type === 'koi' && targetCell.terrain === 'rapid' && (context.bpm || 84) < 132) {
        blockReason = 'Rapid Current! Only the Koi needs 132+ BPM. Tap [♪] to raise the tempo before swimming across.';
        continue;
      }

      // A sealed destination is never broken by ordinary movement. Cast HIT deliberately.
      if (targetCell.dome) {
        blockReason = 'Blocked by Spirit Dome! Select the sealed area and cast a HIT talisman.';
        continue;
      }

      // Case A: Target cell is empty
      if (!targetCell.entity) {
        targetCell.entity = cell.entity;
        cell.entity = null;
        movedAny = true;
        nextSelected.delete(keyOf(r, c));
        nextSelected.add(keyOf(nr, nc));

        // Check if Sundial entered Spirit Vortex
        if (targetCell.entity.type === 'sundial' && targetCell.terrain === 'vortex') {
          events.push({ type: 'VORTEX_DOCKED', r: nr, c: nc });
        }
        continue;
      }

      const collision = PiecePhysics.resolve({
        cell, targetCell, next, rows, cols, r, c, nr, nc, nextSelected, events, context, dirVec
      });
      if (collision) {
        movedAny ||= !!collision.moved;
        if (collision.blockReason) blockReason = collision.blockReason;
        continue;
      }

      blockReason = 'Destination tile is occupied!';
    }

    return {
      board: next,
      moved: movedAny,
      nextSelected: Array.from(nextSelected),
      events,
      blockReason
    };
  }

  // Targeted one-shot talisman effects applied to selected cells
  function applyLiveLawEffects(board, activeLawId, selectedKeys, context) {
    const next = cloneBoard(board);
    const rows = next.length;
    const cols = next[0].length;
    const events = [];

    if (activeLawId === 'HIT') {
      // Shatter Spirit Domes or Gold Jars inside selection OR orthogonally adjacent to selected cells
      const neighbors = [
        { dr: 0, dc: 0 },
        { dr: 0, dc: 1 },
        { dr: 1, dc: 0 },
        { dr: 0, dc: -1 },
        { dr: -1, dc: 0 }
      ];
      const visited = new Set();
      for (const k of selectedKeys) {
        const { r, c } = parseKey(k);
        for (const d of neighbors) {
          const nr = r + d.dr;
          const nc = c + d.dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const nk = keyOf(nr, nc);
          if (visited.has(nk)) continue;
          visited.add(nk);
          const cell = next[nr][nc];
          if (cell.dome) {
            cell.dome = null;
            events.push({ type: 'SHATTER_DOME', r: nr, c: nc });
          }
          if (cell.entity && cell.entity.type === 'jar') {
            const drops = cell.entity.drops || 1;
            cell.entity = { type: 'paint', drops };
            events.push({ type: 'SHATTER_JAR', drops, r: nr, c: nc });
          }
        }
      }
    } else if (activeLawId === 'FIT') {
      // FIT affects selected cells and their immediate neighbors only.
      // The player chooses which split pieces (or which full array) to stitch.
      const scope = new Set();
      const offsets = [{ dr: 0, dc: 0 }, { dr: 0, dc: 1 }, { dr: 1, dc: 0 }, { dr: 0, dc: -1 }, { dr: -1, dc: 0 }];
      for (const k of selectedKeys) {
        const { r, c } = parseKey(k);
        for (const d of offsets) {
          const nr = r + d.dr, nc = c + d.dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) scope.add(keyOf(nr, nc));
        }
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols - 1; c++) {
          if (scope.has(keyOf(r, c)) && scope.has(keyOf(r, c + 1)) &&
              next[r][c].entity?.type === 'pearlL' && next[r][c + 1].entity?.type === 'pearlR') {
            next[r][c].entity = { type: 'dragonPearl' };
            next[r][c + 1].entity = null;
            events.push({ type: 'FUSE_PEARL', r, c });
          }
        }
      }
      const selectedSet = new Set(selectedKeys);
      let fullBoardSelected = true;
      if (fullBoardSelected) {
        for (let r = 0; r < rows && fullBoardSelected; r++) {
          for (let c = 0; c < cols; c++) {
            if (next[r][c].terrain !== 'void' && !selectedSet.has(keyOf(r, c))) { fullBoardSelected = false; break; }
          }
        }
      }
      if (context.mechanics.stitchArray && !context.stitched && fullBoardSelected) {
        events.push({ type: 'STITCH_ARRAY' });
      }
    } else if (activeLawId === 'FISH') {
      // FISH must be aimed at an explicitly selected empty water tile.
      const candidates = selectedKeys.map(parseKey).filter(({ r, c }) => canDropBait(next, r, c, context.mechanics));
      if (candidates.length) {
        const spot = candidates[0];
        next[spot.r][spot.c].entity = { type: 'bait' };
        events.push({ type: 'SPAWN_FISH', r: spot.r, c: spot.c });
      }
    }
    return { board: next, events };
  }

  // Check if current board matches target board
  function checkBoardMatch(curr, target) {
    if (!target || curr.length !== target.length || curr[0].length !== target[0].length) return false;
    for (let r = 0; r < curr.length; r++) {
      for (let c = 0; c < curr[0].length; c++) {
        const a = curr[r][c];
        const b = target[r][c];
        if (!!a.dome !== !!b.dome) return false;
        if (!a.entity && !b.entity) continue;
        if (!a.entity || !b.entity) return false;
        if (a.entity.type !== b.entity.type) return false;
        if (b.entity.type === 'koi') {
          // Growth and cultivation are monotonic: meeting or exceeding the
          // target tier must remain valid, so extra fish can never soft-lock a stage.
          if ((a.entity.size || 1) < (b.entity.size || 1)) return false;
          if ((a.entity.gold || 0) < (b.entity.gold || 0)) return false;
          if (b.entity.dragon && !a.entity.dragon) return false;
          // Koi facing is animated presentation; position, growth, gold and dragon form are the win conditions.
        }
        if (b.entity.type === 'pearl' && !!a.entity.gold !== !!b.entity.gold) return false;
        if (b.entity.type === 'sundial' && a.entity.facing !== b.entity.facing) return false;
      }
    }
    return true;
  }

  return { cloneBoard, keyOf, parseKey, shiftCells, applyLiveLawEffects, checkBoardMatch,
    canDropBait };
})();
