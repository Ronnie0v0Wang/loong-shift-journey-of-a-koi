const ConfigModule = (() => {
  const DIRS = [
    { key: 'R', dx: 1, dy: 0, arrow: '→', label: 'RIGHT' },
    { key: 'D', dx: 0, dy: 1, arrow: '↓', label: 'DOWN' },
    { key: 'L', dx: -1, dy: 0, arrow: '←', label: 'LEFT' },
    { key: 'U', dx: 0, dy: -1, arrow: '↑', label: 'UP' }
  ];

  const SEASONS = [
    { id: 0, name: 'Spring', icon: '🌸', code: 'SPR', fullTitle: '01 · Spring' },
    { id: 1, name: 'Summer', icon: '☀️', code: 'SUM', fullTitle: '02 · Summer' },
    { id: 2, name: 'Autumn', icon: '🍁', code: 'AUT', fullTitle: '03 · Autumn' },
    { id: 3, name: 'Winter', icon: '❄️', code: 'WIN', fullTitle: '04 · Winter' },
    { id: 4, name: 'Millennium', icon: '🐉', code: '1000Y', fullTitle: '05 · Millennium (+1,000 Years)' }
  ];

  const BPM_LEVELS = [84, 108, 132, 152];

  // One-use talismans forged when the 5 letters form these recipes
  const LIVE_LAWS = {
    'SHITF': {
      id: 'HIT',
      label: 'HIT TALISMAN (SHITF)',
      short: 'HIT ×1',
      icon: '💥',
      desc: 'Aim at sealed Domes or Gold Jars, then cast once to shatter them.'
    },
    'SHFIT': {
      id: 'FIT',
      label: 'FIT TALISMAN (SHFIT)',
      short: 'FIT ×1',
      icon: '🧩',
      desc: 'Aim at split Pearls to fuse them, or select all 36 cells to stitch the array.'
    },
    'FISHT': {
      id: 'FISH',
      label: 'FISH TALISMAN (FISHT)',
      short: 'FISH ×1',
      icon: '🐟',
      desc: 'Choose an empty water tile to place one Bait Fish. Eat it to grow.'
    }
  };

  // Crisp Pixel SVG Art Factory
  return { DIRS, SEASONS, BPM_LEVELS, LIVE_LAWS };
})();
