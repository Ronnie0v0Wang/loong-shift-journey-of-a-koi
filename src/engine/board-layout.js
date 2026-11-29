// Level content names occupied tiles by coordinates. Each load owns fresh state.
const BoardLayout = {
  create({ rows, cols, tiles = [] }) {
    if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) {
      throw new Error('A board needs positive integer rows and cols.');
    }
    const board = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({
      terrain: 'water', dome: null, entity: null
    })));
    const placed = new Set();
    for (const [r, c, tile] of tiles) {
      const key = `${r},${c}`;
      if (!board[r]?.[c] || placed.has(key)) throw new Error(`Invalid or duplicate tile ${key}.`);
      if (tile.entity && !SpriteCatalog.has(tile.entity.sprite ?? tile.entity.type)) {
        throw new Error(`Unknown sprite at ${key}: ${tile.entity.sprite ?? tile.entity.type}.`);
      }
      if (tile.terrain === 'void' && (tile.entity || tile.dome)) {
        throw new Error(`A void tile cannot hold a piece or seal at ${key}.`);
      }
      placed.add(key);
      Object.assign(board[r][c], tile);
      if (tile.entity) board[r][c].entity = { ...tile.entity };
    }
    return board;
  }
};
