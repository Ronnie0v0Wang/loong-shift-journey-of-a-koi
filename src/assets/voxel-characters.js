const VoxelSpriteLibrary = (() => {
  const UNIT = 4; // Offscreen pixel scale.
  const TILE_PX = 24 * UNIT; // Offscreen tile resolution.

  // Four koi states on a 24 by 24 sprite.
  function renderKoiOffscreen(kind, phase) {
    const c = document.createElement('canvas');
    c.width = TILE_PX;
    c.height = TILE_PX;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const main = ['#ef4444', '#fb923c', '#facc15', '#ef4444'][kind ?? 0];
    const shade = kind ? '#ca8a04' : '#b91c1c';
    const belly = kind ? '#fef9c3' : '#fecaca';
    const x = 11 * UNIT;
    const y = 10 * UNIT;
    const rect = (a, b, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x + (a - 11) * UNIT, y + (b - 10) * UNIT, w * UNIT, h * UNIT);
    };

    rect(11, 2, 4, 4, '#dc2626'); rect(13, 1, 2, 1, '#facc15');
    rect(2, 8, 5, 8, shade); rect(1, 7, 2, 3, belly); rect(1, 14, 2, 3, belly);
    rect(6, 6, 13, 12, main); rect(8, 14, 10, 4, belly); rect(10, 5, 5, 2, shade);
    if (kind === 3) { rect(6, 6, 6, 8, '#facc15'); rect(7, 7, 3, 2, '#fde68a'); }
    rect(13, 8, 3, 3, '#fff'); rect(15, 9, 1, 1, '#0f172a');
    rect(17, 8, 3, 3, '#fff'); rect(17, 9, 1, 1, '#0f172a');
    rect(19, 13, kind >= 2 ? 5 : 3, 1, '#f59e0b'); rect(19, 15, kind >= 2 ? 4 : 2, 1, '#f59e0b');

    // Crimson crescent on the forehead.
    ctx.globalAlpha = Math.max(0.6, phase);
    for (const [a, b] of [[-1, -1], [-1, 0], [0, 1], [1, 1], [2, 0]]) {
      rect(15 + a * 0.65, 6.6 + b * 0.65, 0.68, 0.68, '#a61532');
    }
    ctx.globalAlpha = 1;
    return c;
  }

  // Five-tile Loong and serpent sprites.
  // State order matches the character gallery.
  function renderLoongOffscreen(state, phase) {
    const c = document.createElement('canvas');
    c.width = 5 * TILE_PX;
    c.height = TILE_PX;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const bob = Math.round(Math.sin(phase * Math.PI * 2) * 0.6);
    const rect = (a, b, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(a * UNIT, (b + bob) * UNIT, w * UNIT, h * UNIT);
    };
    const rectStatic = (a, b, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(a * UNIT, b * UNIT, w * UNIT, h * UNIT);
    };

    if (state === 2) {
      for (let gx = 4; gx <= 116; gx += 12) {
        rectStatic(gx, 1, 2, 22, '#5c4328');
        rectStatic(gx + 1, 1, 1, 22, '#8c663e');
      }
      rectStatic(2, 1, 116, 2, '#785734');
      rectStatic(2, 21, 116, 2, '#785734');
    }

    const palettes = [
      { head: '#ef4444', body: '#fb923c', tail: '#fde68a', belly: '#fef9c3', shade: '#b91c1c', cheek: '#fda4af', horn: '#facc15' },
      { head: '#ffffff', body: '#f8fafc', tail: '#e2e8f0', belly: '#cbd5e1', shade: '#94a3b8', cheek: '#fecdd3', horn: null },
      { head: '#f1f5f9', body: '#e2e8f0', tail: '#cbd5e1', belly: '#94a3b8', shade: '#64748b', cheek: '#fda4af', horn: null },
      { head: '#ecfdf5', body: '#a7f3d0', tail: '#6ee7b7', belly: '#fefce8', shade: '#34d399', cheek: '#fda4af', horn: '#fde047' },
      { head: '#eab308', body: '#facc15', tail: '#ca8a04', belly: '#fef08a', shade: '#854d0e', cheek: null,      horn: '#fef08a' }
    ];
    const p = palettes[state ?? 0];

    // Five-tile curving body.
    rect(112, 11, 5, 3, p.tail);
    rect(105, 10, 8, 5, p.tail);
    rect(96, 9, 10, 7, p.tail);
    rect(98, 14, 7, 2, p.belly);

    rect(84, 11, 13, 8, p.body);
    rect(86, 17, 9, 2, p.belly);
    rect(73, 12, 12, 8, p.body);
    rect(75, 18, 9, 2, p.belly);

    rect(60, 9, 14, 9, p.body);
    rect(62, 16, 10, 2, p.belly);
    rect(48, 7, 13, 9, p.body);
    rect(50, 14, 10, 2, p.belly);

    rect(35, 9, 14, 9, p.body);
    rect(37, 16, 10, 2, p.belly);
    rect(23, 10, 13, 9, p.head);
    rect(25, 17, 10, 2, p.belly);

    const finColor = state === 0 || state === 4 ? '#facc15' : p.shade;
    if (state !== 1 && state !== 2) {
      for (const fx of [38, 52, 65, 78, 90]) {
        rect(fx, fx < 60 ? 5 : 8, 3, 2, finColor);
      }
    }

    if (state === 0) {
      rect(29, 18, 4, 3, p.head);
      rect(27, 20, 2, 2, '#fef08a');
      rect(30, 20, 2, 2, '#fef08a');
    } else if (state === 4) {
      rect(29, 18, 4, 4, '#ca8a04'); rect(27, 21, 5, 2, '#fef08a');
      rect(76, 19, 4, 4, '#ca8a04'); rect(74, 22, 5, 2, '#fef08a');
    }

    // Oversized head.
    rect(5, 6, 19, 13, p.head);
    rect(3, 9, 4, 8, p.head);
    rect(6, 17, 16, 2, p.belly);

    if (state === 4) {
      rect(9, 10, 3, 3, '#fef08a');
      rect(15, 10, 3, 3, '#fef08a');
    } else {
      rect(8, 9, 3, 4, '#ffffff');
      rect(8, 10, 2, 2, '#0f172a');
      rect(8, 9, 1, 1, '#ffffff');
      rect(14, 9, 3, 4, '#ffffff');
      rect(14, 10, 2, 2, '#0f172a');
      rect(14, 9, 1, 1, '#ffffff');
      if (p.cheek) {
        rect(6, 14, 2, 2, p.cheek);
        rect(17, 14, 2, 2, p.cheek);
      }
    }

    if (state === 0 || state === 3 || state === 4) {
      const whisker = state === 3 ? '#fef08a' : '#f59e0b';
      rect(1, 13, 3, 1, whisker);
      rect(0, 14, 2, 2, whisker);
    }

    if (state === 0) {
      rect(16, 2, 2, 4, p.horn);
      rect(17, 1, 2, 1, '#fef08a');
      rect(20, 4, 2, 2, p.horn);
      rect(20, 3, 2, 1, '#991b1b');
    } else if (state === 3) {
      rect(16, 3, 2, 3, p.horn);
      rect(20, 3, 2, 3, p.horn);
    } else if (state === 4) {
      rect(16, 1, 2, 5, p.horn);
      rect(20, 1, 2, 5, p.horn);
    }

    // Crimson crescent pulses in sync with the koi.
    if (state !== 4) {
      ctx.globalAlpha = Math.max(0.6, phase);
      for (const [ca, cb] of [[-1, -1], [-1, 0], [0, 1], [1, 1], [2, 0]]) {
        rect(11.5 + ca * 0.85, 7.2 + cb * 0.85, 0.9, 0.9, '#be123c');
      }
      ctx.globalAlpha = 1;
    }

    if (state === 2) {
      for (let gx = 10; gx <= 110; gx += 20) {
        rectStatic(gx, 1, 2, 22, '#92400e');
      }
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(phase * Math.PI * 4);
      rectStatic(10, 0, 4, 7, '#facc15');
      rectStatic(11, 0, 2, 7, '#fef9c3');
      ctx.globalAlpha = 1;
    }

    return c;
  }

  // Project the pixel canvas into the 3D scene.
  function emitSpriteIn3D(offscreen, x, y, z, tiles, ctx3d, opts = {}) {
    const { ctx, project, scale, isFlat, reducedMotion } = ctx3d;
    const pt = project(x, y, z);
    const w = tiles * scale * pt.zoom * (opts.sizeMul ?? 1);
    const h = 1 * scale * pt.zoom * (opts.sizeMul ?? 1);
    const lift = opts.lift ?? 0;
    const alpha = opts.alpha ?? (isFlat ? 0.82 : 1);

    return [{
      depth: pt.depth + (opts.depthBias ?? 0.35),
      alpha,
      paint() {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        if (opts.flipX) {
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

  // Common level rendering entry point.
  // spec: { type: 'koi' | 'loong', x, y, z, kind?, state?, flipX?, lift?, sizeMul? }
  function emit(spec, ctx3d) {
    const pulsePhase = ctx3d.reducedMotion ? 1 : (0.6 + 0.4 * Math.sin(ctx3d.phase * Math.PI * 2));
    if (spec.type === 'koi') {
      const img = renderKoiOffscreen(spec.kind ?? 0, pulsePhase);
      return emitSpriteIn3D(img, spec.x, spec.y, spec.z, 1, ctx3d, {
        flipX: spec.flipX,
        lift: spec.lift ?? 0,
        sizeMul: spec.sizeMul ?? 1.05,
        depthBias: spec.depthBias ?? 0.42
      });
    }
    if (spec.type === 'loong') {
      const img = renderLoongOffscreen(spec.state ?? 0, pulsePhase);
      return emitSpriteIn3D(img, spec.x, spec.y, spec.z, 5, ctx3d, {
        flipX: spec.flipX,
        lift: spec.lift ?? 0,
        sizeMul: spec.sizeMul ?? 1.0,
        depthBias: spec.depthBias ?? 0.25
      });
    }
    return [];
  }

  return { emit, renderKoiOffscreen, renderLoongOffscreen };
})();
