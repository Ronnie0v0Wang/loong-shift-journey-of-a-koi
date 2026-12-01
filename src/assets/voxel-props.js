const VoxelPropLibrary = (() => {
  const UNIT = 4;
  const TILE_PX = 24 * UNIT; // 96x96

  function makeOffscreen() {
    const c = document.createElement('canvas');
    c.width = TILE_PX;
    c.height = TILE_PX;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { c, ctx };
  }

  // 1. 荷花 (lotus)：翠绿荷叶 + 粉白花瓣 + 金黄花蕊，带轻微呼吸起伏
  function renderLotusOffscreen(phase) {
    const { c, ctx } = makeOffscreen();
    const bob = Math.round(Math.sin(phase * Math.PI * 2) * 0.5);
    const rect = (a, b, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(a * UNIT, (b + bob) * UNIT, w * UNIT, h * UNIT);
    };
    // 荷叶
    rect(4, 15, 16, 4, '#15803d');
    rect(6, 14, 12, 6, '#22c55e');
    rect(8, 15, 8, 3, '#86efac');
    rect(11, 14, 2, 2, '#14532d');
    // 花瓣
    rect(6, 10, 4, 5, '#f472b6');
    rect(14, 10, 4, 5, '#f472b6');
    rect(9, 7, 6, 7, '#fbcfe8');
    rect(10, 6, 4, 3, '#fdf2f8');
    // 花蕊
    rect(11, 9, 2, 2, '#facc15');
    return c;
  }

  // 2. 龙丹 / 龙珠 (pearl / loongPearl)：鎏金圆珠 + 内部流光 + 闪烁高光
  function renderPearlOffscreen(phase, kind = 'gold') {
    const { c, ctx } = makeOffscreen();
    const floatY = Math.round(Math.sin(phase * Math.PI * 2) * 0.8);
    const rect = (a, b, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(a * UNIT, (b + floatY) * UNIT, w * UNIT, h * UNIT);
    };
    const isJade = kind === 'jade';
    const outer = isJade ? '#0f766e' : '#92400e';
    const body = isJade ? '#5eead4' : '#facc15';
    const core = isJade ? '#ccfbf1' : '#fef08a';
    const spark = '#ffffff';

    rect(8, 5, 8, 14, outer);
    rect(6, 7, 12, 10, outer);
    rect(9, 6, 6, 12, body);
    rect(7, 8, 10, 8, body);
    rect(9, 8, 4, 4, core);
    rect(11, 12, 3, 3, core);

    // 同频闪烁星芒
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(phase * Math.PI * 4);
    rect(16, 4, 2, 2, spark);
    rect(5, 16, 1, 1, spark);
    ctx.globalAlpha = 1;
    return c;
  }

  // 3. 龙鳞 (scale)：单片菱形/扇形鳞片，支持 'gold' | 'crimson' | 'jade' | 'white'
  function renderScaleOffscreen(phase, variant = 'gold') {
    const { c, ctx } = makeOffscreen();
    const tilt = Math.round(Math.sin(phase * Math.PI * 2) * 0.5);
    const rect = (a, b, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(a * UNIT, (b + tilt) * UNIT, w * UNIT, h * UNIT);
    };
    const pal = {
      gold:    { edge: '#92400e', main: '#facc15', hi: '#fef9c3' },
      crimson: { edge: '#7f1d1d', main: '#ef4444', hi: '#fecaca' },
      jade:    { edge: '#065f46', main: '#34d399', hi: '#ecfdf5' },
      white:   { edge: '#64748b', main: '#f8fafc', hi: '#ffffff' }
    }[variant] || { edge: '#92400e', main: '#facc15', hi: '#fef9c3' };

    rect(8, 4, 8, 16, pal.edge);
    rect(6, 7, 12, 10, pal.edge);
    rect(9, 5, 6, 14, pal.main);
    rect(7, 8, 10, 8, pal.main);
    rect(9, 7, 4, 4, pal.hi);
    rect(11, 11, 2, 3, pal.hi);
    return c;
  }

  // 4. 龙爪 (claw)：锐利三趾龙爪，支持 'gold' | 'jade' | 'broken'（残缺/断趾状态）
  function renderClawOffscreen(phase, variant = 'gold') {
    const { c, ctx } = makeOffscreen();
    const flex = Math.round(Math.sin(phase * Math.PI * 2) * 0.6);
    const rect = (a, b, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(a * UNIT, b * UNIT, w * UNIT, h * UNIT);
    };
    const isBroken = variant === 'broken';
    const palm = variant === 'jade' ? '#6ee7b7' : isBroken ? '#b45309' : '#f59e0b';
    const nail = variant === 'jade' ? '#fef9c3' : '#fef08a';

    // 掌部与腕部
    rect(12, 11, 8, 7, palm);
    rect(10, 9, 7, 7, palm);
    // 上趾
    rect(6, 5 + flex, 5, 3, palm);
    rect(3, 4 + flex, 3, 2, nail);
    // 中趾
    rect(5, 10, 6, 3, palm);
    rect(2, 10, 3, 2, nail);
    // 下趾（残缺态下缺失或变短）
    if (!isBroken) {
      rect(6, 15 - flex, 5, 3, palm);
      rect(3, 16 - flex, 3, 2, nail);
    } else {
      rect(11, 15, 2, 2, '#991b1b');
    }
    return c;
  }

  function renderClawSocketOffscreen() {
    const { c, ctx } = makeOffscreen();
    const claw = renderClawOffscreen(0, 'broken');
    for (const [x,y] of [[-2,0],[2,0],[0,-2],[0,2]]) ctx.drawImage(claw,x,y);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#ffd482';
    ctx.fillRect(0,0,c.width,c.height);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(claw,0,0);
    return c;
  }

  // 5. 龙门 (gate)：鎏金双柱横匾天门，支持 'normal' | 'ready'（发光待跃态）
  function renderGateOffscreen(phase, ready = false) {
    const { c, ctx } = makeOffscreen();
    const rect = (a, b, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(a * UNIT, b * UNIT, w * UNIT, h * UNIT);
    };
    // 门楣与宝顶
    rect(2, 4, 20, 3, '#7c2d12');
    rect(3, 5, 18, 2, '#facc15');
    rect(10, 1, 4, 3, '#fde047');
    // 左右门柱
    rect(4, 7, 3, 14, '#b45309');
    rect(5, 7, 1, 14, '#fbbf24');
    rect(17, 7, 3, 14, '#b45309');
    rect(18, 7, 1, 14, '#fbbf24');
    // 门洞光幕
    ctx.globalAlpha = ready ? (0.45 + 0.35 * Math.sin(phase * Math.PI * 3)) : 0.25;
    rect(7, 7, 10, 14, ready ? '#fef08a' : '#fef3c7');
    ctx.globalAlpha = 1;
    // 基座
    rect(3, 20, 18, 2, '#78350f');
    return c;
  }

  // 6. 石头 (stone)：厚重圆润青灰岩块 + 高光与暗面阴影
  function renderStoneOffscreen() {
    const { c, ctx } = makeOffscreen();
    const rect = (a, b, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(a * UNIT, b * UNIT, w * UNIT, h * UNIT);
    };
    rect(5, 7, 14, 12, '#475569');
    rect(7, 5, 10, 14, '#64748b');
    rect(4, 10, 16, 7, '#64748b');
    rect(6, 7, 6, 4, '#94a3b8');
    rect(7, 8, 3, 2, '#cbd5e1');
    rect(6, 16, 12, 3, '#334155');
    return c;
  }

  // 7. 激流 (torrent)：流动浪花条带 + 白色水沫，随 phase 连续推进
  function renderTorrentOffscreen(phase) {
    const { c, ctx } = makeOffscreen();
    const shift = Math.floor((phase * 8) % 8);
    const rect = (a, b, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(a * UNIT, b * UNIT, w * UNIT, h * UNIT);
    };
    rect(1, 5, 22, 14, '#0284c7');
    rect(2, 6, 20, 12, '#38bdf8');
    for (let x = -8; x <= 24; x += 8) {
      const wx = x + shift;
      rect(wx, 8, 5, 2, '#bae6fd');
      rect(wx + 2, 12, 6, 2, '#e0f2fe');
      rect(wx + 1, 15, 4, 1, '#ffffff');
    }
    return c;
  }

  function emitSprite(offscreen, spec, ctx3d, defaultDepth = 0.35) {
    const { ctx, project, scale, isFlat } = ctx3d;
    const pt = project(spec.x, spec.y, spec.z);
    const tiles = spec.tiles ?? 1;
    const mul = spec.sizeMul ?? 1.05;
    const w = tiles * scale * pt.zoom * mul;
    const h = 1 * scale * pt.zoom * mul;
    const lift = spec.lift ?? 0;
    const alpha = spec.alpha ?? (isFlat ? 0.88 : 1);

    return [{
      depth: pt.depth + (spec.depthBias ?? defaultDepth),
      alpha,
      paint() {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        if (spec.flipX) {
          ctx.translate(pt.x, pt.y - lift);
          ctx.scale(-1, 1);
          ctx.drawImage(offscreen, -w * 0.5, -h * 0.5, w, h);
        } else {
          ctx.drawImage(offscreen, pt.x - w * 0.5, pt.y - h * 0.5 - lift, w, h);
        }
        ctx.restore();
      }
    }];
  }

  function renderReeds() {
    const { c, ctx } = makeOffscreen();
    for(const [x,height] of [[6,13],[10,17],[14,11],[17,15]]) {
      ctx.fillStyle='#80965a';
      ctx.fillRect(x*UNIT,(21-height)*UNIT,UNIT,height*UNIT);
      ctx.fillStyle='#ae8355';
      ctx.fillRect((x-1)*UNIT,(20-height)*UNIT,3*UNIT,2*UNIT);
      ctx.fillStyle='#bd9365';
      ctx.fillRect((x-1)*UNIT,21*UNIT,3*UNIT,UNIT);
    }
    return c;
  }

  function renderTail(drained) {
    const c=document.createElement('canvas');
    c.width=TILE_PX*3;
    c.height=TILE_PX;
    const ctx=c.getContext('2d');
    const count=drained?7:15;
    for(let i=0;i<count;i++) {
      const y=13+Math.round(Math.sin(i*.39)*4);
      const girth=Math.max(2,7-Math.floor(i/3));
      ctx.fillStyle=drained?'#747f90':'#a35c2a';
      ctx.fillRect((9+i*3)*UNIT,y*UNIT,4*UNIT,girth*UNIT);
      ctx.fillStyle=drained?'#a0a9b0':'#ffd477';
      ctx.fillRect((9+i*3)*UNIT,y*UNIT,4*UNIT,Math.max(1,girth-2)*UNIT);
    }
    return c;
  }

  function emit(spec, ctx3d) {
    const p = ctx3d.reducedMotion ? 0 : ctx3d.phase;
    switch (spec.type) {
      case 'reeds':
        return emitSprite(renderReeds(), spec, ctx3d);
      case 'loongTail':
        return emitSprite(renderTail(spec.drained), {...spec,tiles:3}, ctx3d);
      case 'lotus':
        return emitSprite(renderLotusOffscreen(p), spec, ctx3d, 0.32);
      case 'pearl':
      case 'loongPearl':
        return emitSprite(renderPearlOffscreen(p, spec.variant || 'gold'), spec, ctx3d, 0.44);
      case 'scale':
        return emitSprite(renderScaleOffscreen(p, spec.variant || 'gold'), spec, ctx3d, 0.36);
      case 'clawSocket':
        return emitSprite(renderClawSocketOffscreen(), spec, ctx3d, 0.18);
      case 'claw':
        return emitSprite(renderClawOffscreen(p, spec.variant || 'gold'), spec, ctx3d, 0.38);
      case 'gate':
        return emitSprite(renderGateOffscreen(p, !!spec.ready), spec, ctx3d, 0.46);
      case 'stone':
        return emitSprite(renderStoneOffscreen(), spec, ctx3d, 0.34);
      case 'torrent':
        return emitSprite(renderTorrentOffscreen(p), spec, ctx3d, 0.22);
      default:
        return [];
    }
  }

  return { emit, renderClawOffscreen };
})();
