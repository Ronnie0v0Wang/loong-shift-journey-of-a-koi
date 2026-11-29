// A sprite receives a piece and presentation context and returns SVG markup.
const SpriteCatalog = (() => {
  function getKoiSVG(sizeLv = 1, goldLv = 0, facing = 'R', isDragon = false) {
    // Body scale changes are intentionally obvious at a glance.
    // Lv.1 -> Lv.2 is a large visible jump because Spring only needs one fish.
    const sizeScales = [0.68, 0.88, 1.04, 1.16];
    const scale = sizeScales[Math.max(0, Math.min(4, sizeLv) - 1)];
    const flip = facing === 'L' ? 'scale(-1, 1)' : '';
    const rot = facing === 'D' ? 'rotate(90)' : facing === 'U' ? 'rotate(-90)' : '';
    const bodyMain = isDragon || goldLv >= 2 ? '#facc15' : goldLv === 1 ? '#fb923c' : '#ef4444';
    const bodyShade = isDragon || goldLv >= 2 ? '#ca8a04' : goldLv === 1 ? '#ea580c' : '#b91c1c';
    const belly = isDragon || goldLv >= 1 ? '#fef9c3' : '#fecaca';

    if (isDragon) {
      return `
        <svg viewBox="0 0 24 24" class="w-full h-full p-0.5 overflow-visible" shape-rendering="crispEdges">
          <g transform="translate(12,12) scale(${scale}) ${flip} ${rot} translate(-12,-12)">
            <rect x="11" y="1" width="4" height="4" fill="#dc2626"/>
            <rect x="13" y="0" width="2" height="1" fill="#fde047"/>
            <rect x="8" y="2" width="2" height="3" fill="#fef08a"/>
            <rect x="16" y="2" width="2" height="3" fill="#fef08a"/>
            <rect x="3" y="10" width="4" height="4" fill="#facc15" class="koi-tail"/>
            <rect x="6" y="7" width="12" height="10" fill="#facc15"/>
            <rect x="8" y="13" width="9" height="4" fill="#fef9c3"/>
            <rect x="13" y="8" width="3" height="3" fill="#ffffff"/>
            <rect x="14" y="9" width="1" height="1" fill="#0f172a"/>
            <rect x="17" y="8" width="3" height="3" fill="#ffffff"/>
            <rect x="17" y="9" width="1" height="1" fill="#0f172a"/>
            <rect x="19" y="12" width="3" height="2" fill="#ea580c"/>
          </g>
        </svg>`;
    }

    return `
      <svg viewBox="0 0 24 24" class="w-full h-full p-0.5 overflow-visible" shape-rendering="crispEdges">
        <g transform="translate(12,12) scale(${scale}) ${flip} ${rot} translate(-12,-12)">
          <!-- Fez Red Hat -->
          <rect x="11" y="2" width="4" height="4" fill="#dc2626"/>
          <rect x="13" y="1" width="2" height="1" fill="#facc15"/>
          <!-- Wagging Tail -->
          <g class="koi-tail">
            <rect x="2" y="8" width="5" height="8" fill="${bodyShade}"/>
            <rect x="1" y="7" width="2" height="3" fill="${belly}"/>
            <rect x="1" y="14" width="2" height="3" fill="${belly}"/>
          </g>
          <!-- Chubby Koi Body -->
          <rect x="6" y="6" width="13" height="12" fill="${bodyMain}"/>
          <rect x="8" y="14" width="10" height="4" fill="${belly}"/>
          <rect x="10" y="5" width="5" height="2" fill="${bodyShade}"/>
          <!-- Derpy Cross-Eyes -->
          <rect x="13" y="8" width="3" height="3" fill="#ffffff"/>
          <rect x="15" y="9" width="1" height="1" fill="#0f172a"/>
          <rect x="17" y="8" width="3" height="3" fill="#ffffff"/>
          <rect x="17" y="9" width="1" height="1" fill="#0f172a"/>
          <!-- Goofy Whiskers -->
          <rect x="19" y="13" width="3" height="1" fill="#f59e0b"/>
          <rect x="19" y="15" width="2" height="1" fill="#f59e0b"/>
        </g>
      </svg>`;
  }

  const sprites = {
    koi(entity, opts) {
      return getKoiSVG(entity.size || 1, entity.gold || 0, entity.dir || 'R', !!entity.dragon);
    },
    boulder(entity, opts) {
      return `
        <svg viewBox="0 0 24 24" class="w-full h-full p-1" shape-rendering="crispEdges">
          <rect x="5" y="6" width="14" height="13" fill="#64748b"/>
          <rect x="7" y="4" width="10" height="2" fill="#94a3b8"/>
          <rect x="6" y="7" width="6" height="4" fill="#cbd5e1"/>
          <rect x="5" y="16" width="14" height="3" fill="#334155"/>
        </svg>`;
    },
    lotus(entity, opts) {
      return `
        <svg viewBox="0 0 24 24" class="w-full h-full p-1" shape-rendering="crispEdges">
          <rect x="5" y="13" width="14" height="5" fill="#16a34a"/>
          <rect x="9" y="7" width="6" height="6" fill="#f472b6"/>
          <rect x="7" y="9" width="10" height="4" fill="#fbcfe8"/>
          <rect x="11" y="9" width="2" height="2" fill="#facc15"/>
        </svg>`;
    },
    bait(entity, opts) {
      return `
        <svg viewBox="0 0 24 24" class="bait-sprite w-full h-full p-0.5" shape-rendering="crispEdges">
          <rect x="2" y="10" width="5" height="5" fill="#0284c7"/>
          <rect x="5" y="8" width="13" height="10" fill="#7dd3fc"/>
          <rect x="8" y="6" width="8" height="2" fill="#bae6fd"/>
          <rect x="7" y="10" width="3" height="3" fill="#e0f2fe"/>
          <rect x="15" y="10" width="2" height="2" fill="#0f172a"/>
          <rect x="18" y="11" width="4" height="4" fill="#38bdf8"/>
          <rect x="10" y="18" width="5" height="2" fill="#38bdf8"/>
        </svg>`;
    },
    jar(entity, opts) {
      return `
        <svg viewBox="0 0 24 24" class="w-full h-full p-1" shape-rendering="crispEdges">
          <rect x="8" y="4" width="8" height="2" fill="#b45309"/>
          <rect x="6" y="6" width="12" height="13" fill="#d97706"/>
          <rect x="8" y="9" width="8" height="6" fill="#facc15"/>
          <text x="12" y="14" text-anchor="middle" font-size="6" font-weight="bold" fill="#78350f">×${entity.drops || 1}</text>
        </svg>`;
    },
    paint(entity, opts) {
      return `
        <div class="relative w-full h-full flex items-center justify-center">
          <svg viewBox="0 0 24 24" class="w-full h-full p-1" shape-rendering="crispEdges">
            <rect x="4" y="7" width="16" height="11" fill="#facc15"/>
            <rect x="6" y="5" width="12" height="14" fill="#fde047"/>
            <rect x="8" y="8" width="4" height="3" fill="#fef9c3"/>
          </svg>
          <span class="absolute bottom-0.5 right-0.5 bg-slate-900 text-amber-300 text-[8px] font-black px-1 rounded">🎨×${entity.drops || 1}</span>
        </div>`;
    },
    pearl(entity, opts) {
      const outline = entity.gold ? '#925414' : '#4f617f';
      const fill = entity.gold ? '#facc15' : '#d8dce9';
      const shine = entity.gold ? '#fff7c1' : '#fff';
      return `
        <svg viewBox="0 0 24 24" class="w-full h-full p-1" shape-rendering="crispEdges">
          <path d="M9 4h6v2h3v2h2v8h-2v2h-3v2H9v-2H6v-2H4V8h2V6h3z" fill="${outline}"/>
          <path d="M9 6h6v2h3v8h-3v2H9v-2H6V8h3z" fill="${fill}"/>
          <path d="M8 9h2V7h4v2h-3v3H8z" fill="${shine}"/>
        </svg>`;
    },
    pearlL(entity, opts) {
      return `
        <svg viewBox="0 0 24 24" class="w-full h-full p-1" shape-rendering="crispEdges">
          <rect x="11" y="5" width="8" height="14" fill="#475569"/>
          <rect x="9" y="7" width="10" height="10" fill="#475569"/>
          <rect x="12" y="7" width="3" height="4" fill="#94a3b8"/>
        </svg>`;
    },
    pearlR(entity, opts) {
      return `
        <svg viewBox="0 0 24 24" class="w-full h-full p-1" shape-rendering="crispEdges">
          <rect x="5" y="5" width="8" height="14" fill="#475569"/>
          <rect x="5" y="7" width="10" height="10" fill="#475569"/>
        </svg>`;
    },
    gateDragon(entity, opts) {
      return `<div class="relative w-full h-full">${getKoiSVG(entity.size || 3, entity.gold || 2, entity.dir || 'D', true)}<span class="absolute bottom-0 right-0 text-[8px]">💤</span></div>`;
    },
    snake(entity, opts) {
      return `<svg viewBox="0 0 24 24" class="w-full h-full p-1" shape-rendering="crispEdges"><path d="M4 17h5v-3h4v-3h5V8h3v5h-4v3h-5v3H6z" fill="#16a34a"/><rect x="15" y="4" width="6" height="4" fill="#dc2626"/><rect x="17" y="3" width="3" height="1" fill="#facc15"/><rect x="19" y="9" width="2" height="2" fill="#fff"/><rect x="20" y="10" width="1" height="1" fill="#0f172a"/></svg>`;
    },
    dragonPearl(entity, opts) {
      return `<svg viewBox="0 0 24 24" class="w-full h-full p-1" shape-rendering="crispEdges"><rect x="7" y="4" width="10" height="16" fill="#facc15"/><rect x="4" y="7" width="16" height="10" fill="#fde047"/><rect x="8" y="7" width="4" height="4" fill="#fff7ae"/><rect x="17" y="3" width="2" height="2" fill="#fff"/></svg>`;
    },
    gate(entity, opts) {
      return `<svg viewBox="0 0 24 24" class="w-full h-full p-1" shape-rendering="crispEdges"><rect x="3" y="3" width="18" height="3" fill="#7c2d12"/><rect x="5" y="6" width="3" height="14" fill="#b45309"/><rect x="16" y="6" width="3" height="14" fill="#b45309"/><rect x="8" y="8" width="8" height="12" fill="#fef3c7"/><rect x="10" y="10" width="4" height="10" fill="#f59e0b"/><rect x="10" y="2" width="4" height="2" fill="#facc15"/></svg>`;
    },
    sundial(entity, opts) {
      const rotMap = { E: 0, S: 90, W: 180, N: 270 };
      const deg = rotMap[entity.facing || 'E'] || 0;
      return `
        <svg viewBox="0 0 24 24" class="w-full h-full p-1" shape-rendering="crispEdges">
          <path d="M6 3h12l3 3v12l-3 3H6l-3-3V6z" fill="#fff2b8" stroke="#3b2a35"/>
          <path d="M12 5v2m0 10v2M5 12h2m10 0h2" stroke="#684955"/>
          <g transform="rotate(${deg} 12 12)">
            <path d="M6 12h11M14 8l5 4-5 4" fill="none" stroke="#8c2541" stroke-width="2"/>
          </g>
          <circle cx="12" cy="12" r="1.3" fill="#35223a"/>
        </svg>`;
    },
  };

  function render(piece, context = {}) {
    const key = piece?.sprite ?? piece?.type;
    return Object.hasOwn(sprites, key) ? sprites[key](piece, context) : '';
  }

  return { render, has: type => Object.hasOwn(sprites, type) };
})();
