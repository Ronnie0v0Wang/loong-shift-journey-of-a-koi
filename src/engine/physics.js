// Receives tiles from the engine's working copy, never live state or DOM.
// A handler may mutate that copy and return { moved: true } or { blockReason }.
const PiecePhysics = (() => {
  const keyOf = (r, c) => `${r},${c}`;

  function eatBait({ cell, targetCell, r, c, nr, nc, nextSelected, events }) {
    cell.entity.size = Math.min(4, (cell.entity.size || 1) + 1);
    const grownSize = cell.entity.size;
    targetCell.entity = cell.entity;
    cell.entity = null;

    nextSelected.delete(keyOf(r, c));
    nextSelected.add(keyOf(nr, nc));
    events.push({ type: 'ATE_FISH', size: grownSize, r: nr, c: nc });
    return { moved: true };
  }

  function dye({ cell, targetCell, r, c, nr, nc, nextSelected, events, context }) {
    const paintMoves = cell.entity.type === 'paint';
    const paint = paintMoves ? cell.entity : targetCell.entity;
    const recipient = paintMoves ? targetCell.entity : cell.entity;

    const koi = recipient.type === 'koi';
    const reward = context.stageGoldReward || 1;
    const alreadyDyed = koi ? (recipient.gold || 0) >= reward : recipient.gold;
    // Winter's only drop can still clear after eating the Dragon Pearl.
    const winterOffering = context.mechanics.dragonInkOffering && koi && recipient.dragon && alreadyDyed;
    if (alreadyDyed && !winterOffering) {
      return { blockReason: koi
        ? 'The Koi is already gold. Save the remaining ink for the Pearl.'
        : 'The Pearl is already gold. Save the remaining ink for the Koi.' };
    }
    if (!winterOffering) recipient.gold = koi ? reward : true;
    paint.drops -= 1;
    events.push({
      type: winterOffering ? 'WINTER_INK_CLEARED' : koi ? 'DYED_KOI' : 'DYED_PEARL',
      gold: recipient.gold,
      drops: paint.drops
    });
    if (paint.drops === 0) {
      if (!paintMoves) {
        targetCell.entity = recipient;
        nextSelected.add(keyOf(nr, nc));
      }
      cell.entity = null;
      nextSelected.delete(keyOf(r, c));
    }

    return { moved: true };
  }

  function ejectDragon({ cell, targetCell, next, r, c, nr, nc, nextSelected, events, context, dirVec }) {
    if (!context.mechanics.isGateApproach?.(r, c, nr, nc, dirVec.key)) {
      return { blockReason: 'The Dragon Gate only yields to a grown Koi pushing UP from directly below.' };
    }
    if ((cell.entity.size || 1) < 2) {
      return { blockReason: 'Too small to enter the Dragon Gate. Eat one FISH first.' };
    }
    if (!cell.entity.gold || !next.some(row => row.some(tile => tile.entity?.type === 'pearl' && tile.entity.gold))) {
      return { blockReason: 'Dye the Koi and the Pearl with one drop of Gold Ink each before entering the Gate.' };
    }
    const [snakeR, snakeC] = context.mechanics.gateExits.snake;
    const [pearlR, pearlC] = context.mechanics.gateExits.pearl;
    const snakeCell = next[snakeR]?.[snakeC];
    const pearlCell = next[pearlR]?.[pearlC];
    const landingBlocked = tile => !tile || tile.terrain === 'void' || tile.dome || tile.entity;
    if (landingBlocked(snakeCell) || landingBlocked(pearlCell)) {
      return { blockReason: 'The current cannot return the fallen dragon: clear the two bottom landing cells first.' };
    }
    targetCell.entity = cell.entity;
    cell.entity = null;
    snakeCell.entity = { type: 'snake', hat: true };
    pearlCell.entity = { type: 'dragonPearl' };

    nextSelected.delete(keyOf(r, c));
    nextSelected.add(keyOf(nr, nc));
    events.push({ type: 'DRAGON_EJECTED', gateR: nr, gateC: nc, snakeR, snakeC, pearlR, pearlC });
    return { moved: true };
  }

  function eatDragonPearl({ cell, targetCell, r, c, nr, nc, nextSelected, events, context }) {
    if (!context.mechanics.allowDragonPearl) {
      return { blockReason: 'Leave the Dragon Pearl in place. Its time comes in Winter.' };
    }
    cell.entity.dragon = true;
    cell.entity.gold = 2;
    const grown = cell.entity;
    targetCell.entity = grown;
    cell.entity = null;

    nextSelected.delete(keyOf(r, c));
    nextSelected.add(keyOf(nr, nc));
    events.push({ type: 'ATE_DRAGON_PEARL', r: nr, c: nc });
    return { moved: true };
  }

  function push({ cell, targetCell, next, rows, cols, r, c, nr, nc, nextSelected, events, context, dirVec }) {
    if (targetCell.entity.type === 'sundial') {
      if (targetCell.terrain === 'vortex') {
        return { blockReason: context.winterPassageOpen
          ? 'The passage is open. Tap 1000Y to continue.'
          : 'The ring holds the Sundial in place. Select the dial to turn its needle.' };
      }
      if (!context.allowSundialMove) return { blockReason: 'The Sundial is anchored. Check its seal.' };
    }
    if (targetCell.entity.type === 'boulder' && (cell.entity.size || 1) < 2) {
      return { blockReason: 'Koi too small to push Boulder! Craft FISH ×1 & eat to reach Size Lv.2.' };
    }
    const rawNnr = nr + dirVec.dy;
    const rawNnc = nc + dirVec.dx;
    if (cell.entity.type === 'koi' && (rawNnr < 0 || rawNnr >= rows || rawNnc < 0 || rawNnc >= cols)) {
      return { blockReason: 'There is no room beyond the object at the pond edge!' };
    }
    const nnr = (rawNnr + rows) % rows;
    const nnc = (rawNnc + cols) % cols;
    const beyondCell = next[nnr][nnc];
    if (beyondCell.terrain === 'vortex' && targetCell.entity.type !== 'sundial') {
      return { blockReason: 'The fixed ring is a socket for the Sundial.' };
    }
    if (beyondCell.terrain !== 'void' && !beyondCell.dome && !beyondCell.entity) {
      beyondCell.entity = targetCell.entity;
      targetCell.entity = cell.entity;
      cell.entity = null;

      nextSelected.delete(keyOf(r, c));
      nextSelected.add(keyOf(nr, nc));

      if (beyondCell.entity.type === 'sundial' && beyondCell.terrain === 'vortex') {
        events.push({ type: 'VORTEX_DOCKED', r: nnr, c: nnc });
      }
      return { moved: true };
    } else {
      return { blockReason: 'Path beyond object is blocked!' };
    }
  }

  const interactions = {
    'koi:bait': eatBait,
    'koi:paint': dye,
    'pearl:paint': dye,
    'paint:koi': dye,
    'paint:pearl': dye,
    'koi:gateDragon': ejectDragon,
    'koi:dragonPearl': eatDragonPearl,
    'koi:boulder': push,
    'koi:sundial': push
  };

  function resolve(input) {
    const pair = `${input.cell.entity.type}:${input.targetCell.entity.type}`;
    const handler = input.context.mechanics.collisions?.[pair] ?? interactions[pair];
    return handler?.(input);
  }

  return { resolve };
})();
