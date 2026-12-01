const AppController = (() => {
  let stageIdx = 0;
  let board = [];
  let targetBoard = null;
  let undoStack = [];

  // Direction input state only remembers the most recently pressed direction.
  let moveDirIdx = 0; // 0:R, 1:D, 2:L, 3:U

  // Special Stage Flags
  let winterVortexAwake = false;
  let winterSecretUnlocked = false;
  let millenniumStitched = false;
  let ascendedDragon = false;
  let fishLawSpawned = false;
  let recentFishDrop = null;
  let talismanInventory = [];
  let selectedTalismanIndex = 0;
  let victoryTimer = null;

  // Ambient Particles
  let particles = [];

  function pushUndo() {
    undoStack.push({
      board: GridMathModule.cloneBoard(board),
      letters: VerbForgeModule.getLetters(),
      bpmIndex: AudioModule.getBPMIndex(),
      moveDirIdx,
      winterVortexAwake,
      winterSecretUnlocked,
      millenniumStitched,
      ascendedDragon,
      fishLawSpawned,
      talismanInventory: [...talismanInventory],
      selectedTalismanIndex,
      selection: SelectionController.getSelection()
    });
    if (undoStack.length > 40) undoStack.shift();
  }

  function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
      overlay.classList.remove('flex');
    }
  }

  function undo() {
    recentFishDrop = null;
    if (victoryTimer) {
      clearTimeout(victoryTimer);
      victoryTimer = null;
    }
    closeModal();
    if (undoStack.length === 0) {
      showToast('Nothing to undo!', '⚠️');
      AudioModule.playSFX('error');
      return;
    }
    const snap = undoStack.pop();
    board = snap.board;
    VerbForgeModule.setLetters(snap.letters);
    AudioModule.setBPMIndex(snap.bpmIndex);
    moveDirIdx = snap.moveDirIdx;
    winterVortexAwake = snap.winterVortexAwake;
    winterSecretUnlocked = snap.winterSecretUnlocked;
    millenniumStitched = snap.millenniumStitched;
    ascendedDragon = !!snap.ascendedDragon;
    fishLawSpawned = !!snap.fishLawSpawned;
    talismanInventory = [...(snap.talismanInventory || [])];
    selectedTalismanIndex = Math.max(0, Math.min(snap.selectedTalismanIndex || 0, Math.max(0, talismanInventory.length - 1)));
    if (snap.selection) SelectionController.setSelection(snap.selection.domain, snap.selection.keys);
    AudioModule.playSFX('select');
    showToast('Rewound 1 step.', '⏪');
    renderAll();
  }

  function loadStage(idx) {
    if (victoryTimer) {
      clearTimeout(victoryTimer);
      victoryTimer = null;
    }
    closeModal();
    stageIdx = idx;
    const stage = LevelRegistry.STAGES[stageIdx];
    board = stage.buildInitial();
    targetBoard = stage.buildTarget();
    undoStack = [];

    VerbForgeModule.resetWord();
    moveDirIdx = 0;

    winterVortexAwake = false;
    winterSecretUnlocked = false;
    millenniumStitched = false;
    ascendedDragon = false;
    fishLawSpawned = false;
    recentFishDrop = null;
    talismanInventory = [];
    selectedTalismanIndex = 0;

    AudioModule.setBPMIndex(stage.initialBpmIndex);

    document.body.className = `season-${stage.season} flex flex-col items-center justify-between py-2 px-2 sm:px-4`;
    SelectionController.setSelection(stage.defaultDomain || 'board', stage.defaultSelected);

    initAmbientParticles(stage.season);
    showToast(stageIdx === 0
      ? 'The pond is quiet. The little koi is hungry.'
      : `Entered ${stage.title}. Use the D-pad or arrow keys to move.`, ConfigModule.SEASONS[stage.season].icon);
    renderAll();
  }

  function showToast(msg, icon = '✨') {
    const toastIcon = document.getElementById('toast-icon');
    const toastText = document.getElementById('toast-text');
    if (toastIcon) toastIcon.textContent = icon;
    if (toastText) toastText.textContent = msg;
  }

  function isStageSolved() {
    const stage = LevelRegistry.STAGES[stageIdx];
    return stage.isComplete?.({ board, winterSecretUnlocked, ascendedDragon }) ??
      GridMathModule.checkBoardMatch(board, targetBoard);
  }

  function awakenWinterVortex() {
    const mechanics = LevelRegistry.STAGES[stageIdx].mechanics;
    if (winterVortexAwake || !mechanics.vortexReady?.(board)) return;
    winterVortexAwake = true;
    const [r, c] = mechanics.vortexSocket;
    const socket = board[r][c];
    socket.terrain = 'vortex';
    if (socket.entity?.type === 'sundial') {
      SelectionController.setSelection('board', [GridMathModule.keyOf(r, c)]);
    }
    showToast('The current folds into a fixed ring.', '🌀');
    AudioModule.playSFX('forge');
  }

  function winterPhase() {
    if (winterSecretUnlocked) return 'open';
    if (!winterVortexAwake) return 'landing';
    const [row, col] = LevelRegistry.STAGES[stageIdx].mechanics.vortexSocket;
    return board[row][col].entity?.type === 'sundial' ? 'aim' : 'move';
  }

  function winterNextStep() {
    const phase = winterPhase();
    if (phase === 'open') return 'Time opens. Tap 1000Y.';
    if (phase === 'aim') return 'Line up the needle with the notch.';
    if (phase === 'move') {
      const [row, col] = LevelRegistry.STAGES[stageIdx].mechanics.vortexSocket;
      return board[row][col].entity
        ? 'Clear the piece from the ring so the Sundial can enter.'
        : 'Move the Sundial into the fixed ring.';
    }
    const tiles = board.flat();
    if (tiles.some(tile => tile.entity?.type === 'sundial' && tile.dome)) return 'A seal holds the Sundial in place.';
    if (!tiles.some(tile => tile.entity?.dragon)) return 'The Snake left the Dragon Pearl for you.';
    if (tiles.some(tile => tile.entity?.type === 'jar')) return 'Open the jar to release the remaining Winter Ink.';
    if (tiles.some(tile => tile.entity?.type === 'paint')) return 'Move the ink into the Golden Dragon to clear the last drop.';
    return 'Bring the Golden Dragon to the marked landing.';
  }

  function springGuide(solved, koiSize) {
    if (solved) return 'The koi reached the sheltered landing. Tap Spring to head upstream.';
    if (VerbForgeModule.getActiveLaw()?.id === 'FISH') return 'Drop bait on a marked water tile.';
    if (koiSize < 2) {
      return board.some(row => row.some(cell => cell.entity?.type === 'bait'))
        ? 'Swim into the bait. The koi will grow strong enough to push the boulder.'
        : 'The little koi needs fish before it can climb the falls.';
    }
    return LevelRegistry.STAGES[stageIdx].mechanics.sheltered(board)
      ? 'The boulder shelters the landing. Swim into the ring of calm water.'
      : 'Set the boulder in its dashed bed to shelter the landing.';
  }

  function stageStory(stage, koiEntity) {
    const tiles = board.flat();
    if (stageIdx === 0 && koiEntity?.size >= 2 && LevelRegistry.STAGES[stageIdx].mechanics.sheltered(board)) {
      return 'The boulder breaks the current. In its shelter, the koi sees a way upstream.';
    }
    if (stageIdx === 1 && tiles.some(tile => tile.entity?.type === 'snake')) {
      return 'The dragon falls, drops the Dragon Pearl, and becomes a snake. You take the seat. You are still a koi.';
    }
    if (stageIdx === 2 && tiles.some(tile => tile.entity?.type === 'snake' && !tile.dome)
      && tiles.some(tile => tile.entity?.type === 'dragonPearl')) {
      return 'The snake recognizes your red hat. “I once leapt for the same seat. Take the pearl I couldn’t keep.”';
    }
    if (stageIdx === 3 && koiEntity?.dragon) {
      if (winterSecretUnlocked) return 'The sundial turns. A thousand years rush through the opening.';
      return winterVortexAwake
        ? 'One seat, one fall, over and over. The current has opened a vortex. The sundial might turn the cycle.'
        : 'The pearl made you a dragon. There is still only one seat. Another koi will come for it.';
    }
    if (stageIdx === 4 && millenniumStitched) {
      return ascendedDragon
        ? 'The dragon, the snake, and the new koi cross the gate together.'
        : 'The four seasons meet at the gate. Its hinges can move now.';
    }
    return stage.story;
  }

  // World-meta cells are direct tap actions. They are intentionally not
  // activated by SPACE, which is reserved exclusively for talisman casting.
  function activateMetaCell(key, event = {}) {
    SelectionController.setSelection('meta', [key]);
    if (key === 'tempo') {
      const currentIndex = AudioModule.getBPMIndex();
      const delta = event.shiftKey ? -1 : 1;
      const nextIndex = Math.max(0, Math.min(ConfigModule.BPM_LEVELS.length - 1, currentIndex + delta));
      if (nextIndex === currentIndex) {
        showToast(event.shiftKey ? 'Tempo is already at the minimum: 84 BPM.' : 'Tempo is already at the maximum: 152 BPM.', '🎵');
        AudioModule.playSFX('error');
        renderAll();
        return;
      }
      pushUndo();
      const bpm = AudioModule.setBPMIndex(nextIndex);
      AudioModule.playSFX('forge');
      showToast(`TEMPO ${event.shiftKey ? 'LOWERED' : 'RAISED'} · ${bpm} BPM${bpm >= 132 ? ' · Koi can cross Rapid Current' : ' · Koi still needs 132 BPM for Rapid Current'}`, '🎵');
      renderAll();
      return;
    }
    if (key === 'season') {
      if (stageIdx === 3) {
        showToast(winterSecretUnlocked ? 'Tap 1000Y to cross the opening.' : winterNextStep(), '🌀');
        renderAll();
        return;
      }
      if (!isStageSolved()) {
        const springKoi = stageIdx === 0 ? board.flat().find(tile => tile.entity?.type === 'koi')?.entity : null;
        showToast(springKoi ? springGuide(false, springKoi.size || 1) : 'The Current Pond must match the Target Vision before advancing.', '🔒');
        AudioModule.playSFX('error');
        renderAll();
        return;
      }
      if (LevelRegistry.STAGES[stageIdx].next) {
        AudioModule.playSFX('ascend');
        spawnBurstParticles(window.innerWidth / 2, 160, '#fde047', 28);
        loadStage(LevelRegistry.find(LevelRegistry.STAGES[stageIdx].next).id);
        return;
      }
      showToast('The Millennium has no later Season.', '⏳');
      renderAll();
      return;
    }
    if (key === 'secret') {
      if (!winterSecretUnlocked) {
        showToast(stageIdx === 3 ? winterNextStep() : 'The mystery is still locked.', '🔒');
        AudioModule.playSFX('error');
        renderAll();
        return;
      }
      if (stageIdx === 4) {
        showToast('You are already in the Millennium.', '⏳');
        renderAll();
        return;
      }
      AudioModule.playSFX('ascend');
      spawnBurstParticles(window.innerWidth / 2, 160, '#facc15', 36);
      loadStage(4);
    }
  }

  function spawnBurstParticles(cx, cy, color, count = 24) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 1.5 + Math.random() * 3.5;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: 5 + Math.floor(Math.random() * 4),
        color,
        life: 36 + Math.floor(Math.random() * 20),
        burst: true
      });
    }
  }

  // Talisman crafting and casting are separate actions: spelling creates an item;
  // selecting a board target and pressing SPACE spends it exactly once.
  function getTalismanMeta(id) {
    return Object.values(ConfigModule.LIVE_LAWS).find(item => item.id === id) || null;
  }

  function getSelectedTalisman() {
    if (!talismanInventory.length) return null;
    selectedTalismanIndex = Math.max(0, Math.min(selectedTalismanIndex, talismanInventory.length - 1));
    return talismanInventory[selectedTalismanIndex];
  }

  function getSelectedTalismanMeta() {
    const item = getSelectedTalisman();
    return item ? getTalismanMeta(item.id) : null;
  }

  function countTalisman(id) {
    return talismanInventory.filter(item => item.id === id).length;
  }

  function craftTalisman(id) {
    talismanInventory.push({ id });
    selectedTalismanIndex = talismanInventory.length - 1;
  }

  function loadCraftedTalisman() {
    const recipe = VerbForgeModule.getActiveLaw();
    if (!recipe) return false;
    pushUndo();
    craftTalisman(recipe.id);
    fishLawSpawned = false;
    // Loading is the commit point: only now does the live word return to SHIFT.
    VerbForgeModule.resetWord();
    SelectionController.setSelection('board', []);
    moveDirIdx = 0;
    AudioModule.playSFX('forge');
    showToast(`${recipe.id} loaded into the pouch ×${countTalisman(recipe.id)}. Word reset to S H I F T.`, recipe.icon);
    renderAll();
    return true;
  }

  function cycleTalisman(delta = 1) {
    if (explainReadyRecipe()) return;
    if (!talismanInventory.length) {
      showToast('Your pouch is empty. Forge HIT, FIT, or FISH, then tap the pouch to load it.', '📜');
      return;
    }
    if (talismanInventory.length > 1) {
      selectedTalismanIndex = (selectedTalismanIndex + delta + talismanInventory.length) % talismanInventory.length;
    }
    const meta = getSelectedTalismanMeta();
    showToast(talismanInventory.length > 1
      ? `Selected ${meta?.label || 'Talisman'} · ${countTalisman(meta?.id)} stored. Select board targets, then press SPACE to cast.`
      : `${meta?.label || 'Talisman'} selected · 1 stored. Select board targets, then press SPACE to cast.`, meta?.icon || '📜');
    AudioModule.playSFX('select');
    renderAll();
  }

  function consumeSelectedTalisman() {
    if (!talismanInventory.length) return;
    talismanInventory.splice(selectedTalismanIndex, 1);
    if (selectedTalismanIndex >= talismanInventory.length) selectedTalismanIndex = Math.max(0, talismanInventory.length - 1);
  }

  function castTalismanOnSelection(spellId, selKeys) {
    const meta = getTalismanMeta(spellId);
    if (!meta) return [];
    const ctx = {
      mechanics: LevelRegistry.STAGES[stageIdx].mechanics,
      stitched: millenniumStitched
    };
    const lawRes = GridMathModule.applyLiveLawEffects(board, spellId, selKeys, ctx);
    if (!lawRes.events.length) return [];
    board = lawRes.board;

    const domeCount = lawRes.events.filter(ev => ev.type === 'SHATTER_DOME').length;
    const jarEvents = lawRes.events.filter(ev => ev.type === 'SHATTER_JAR');
    const fuseCount = lawRes.events.filter(ev => ev.type === 'FUSE_PEARL').length;
    const fishEvent = lawRes.events.find(ev => ev.type === 'SPAWN_FISH');
    if (domeCount || jarEvents.length) {
      const drops = jarEvents.reduce((sum, ev) => sum + (ev.drops || 1), 0);
      const parts = [];
      if (domeCount) parts.push(`${domeCount} Spirit ${domeCount === 1 ? 'Dome' : 'Domes'}`);
      if (jarEvents.length) parts.push(`${jarEvents.length} Gold ${jarEvents.length === 1 ? 'Jar' : 'Jars'}`);
      showToast(`${meta.label} cast! Shattered ${parts.join(' + ')}${drops ? ` · Gold Ink ${drops} drop(s) created` : ''}.`, '💥');
      AudioModule.playSFX('shatter');
    }
    if (fuseCount) {
      showToast(`FIT cast! Fused ${fuseCount} split Pearl pair${fuseCount === 1 ? '' : 's'}.`, '🧩');
      AudioModule.playSFX('forge');
    }
    if (fishEvent) {
      showToast('FISH cast! Bait appeared on your chosen tile. Eat it to grow one size level.', '🐟');
      AudioModule.playSFX('forge');
      fishLawSpawned = true;
    }
    for (const ev of lawRes.events) {
      if (ev.type === 'STITCH_ARRAY') {
        millenniumStitched = true;
        const [r, c] = LevelRegistry.STAGES[stageIdx].mechanics.stitchGate;
        board[r][c].terrain = 'gate';
        AudioModule.playSFX('ascend');
        showToast('FIT cast! The 6×6 array is stitched. The one-seat Dragon Gate is exposed at (2,2).', '🚪');
      }
    }
    return lawRes.events;
  }

  // Direction keys and the visible D-pad move board pieces / shuffle letters.
  // They never cast a spell; SPACE is handled by castSelectedTalisman() below.
  function explainReadyRecipe(recipe = VerbForgeModule.getActiveLaw()) {
    if (!recipe) return false;
    if (recipe.id === 'FISH') {
      showToast('FISH READY. Tap highlighted water to drop bait. With a keyboard, focus a marked tile and press Enter.', recipe.icon);
    } else if (recipe.id === 'HIT' && !board.some(row => row.some(cell => cell.dome || cell.entity?.type === 'jar'))) {
      showToast('HIT READY. There is no seal or jar to break in this pond.', recipe.icon);
    } else {
      showToast(`${recipe.id} ready. Load it into the pouch, then aim and cast.`, recipe.icon);
    }
    return true;
  }

  function dropReadyFish(key, tile) {
    // Spelling and dropping are separate undo steps. The direct drop uses
    // the same spell effects as the pouch without changing stored spells.
    const { r, c } = GridMathModule.parseKey(key);
    if (!GridMathModule.canDropBait(board, r, c, LevelRegistry.STAGES[stageIdx].mechanics)) return;
    pushUndo();
    if (!castTalismanOnSelection('FISH', [key]).length) {
      undoStack.pop();
      return;
    }
    VerbForgeModule.resetWord();
    recentFishDrop = { key, until: performance.now() + 450 };
    const koiRow = board.findIndex(row => row.some(cell => cell.entity?.type === 'koi'));
    if (koiRow >= 0) {
      const koiCol = board[koiRow].findIndex(cell => cell.entity?.type === 'koi');
      SelectionController.setSelection('board', [GridMathModule.keyOf(koiRow, koiCol)]);
    }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const { x, y, width, height } = tile.getBoundingClientRect();
      spawnBurstParticles(x + width / 2, y + height / 2, '#67e8f9', 14);
    }
    renderAll();
  }

  function triggerDirectionalShift(dirIndex) {
    moveDirIdx = dirIndex;
    executeActiveShift();
  }

  function castSelectedTalisman() {
    AudioModule.initIfNeeded();
    if (explainReadyRecipe()) return;
    const sel = SelectionController.getSelection();
    if (sel.domain !== 'board' || !sel.keys.length) {
      showToast('SPACE casts a loaded talisman. Load one and select a board target.', '📜');
      AudioModule.playSFX('error');
      return;
    }
    const talisman = getSelectedTalisman();
    const meta = getSelectedTalismanMeta();
    if (!talisman || !meta) {
      showToast('The pouch is empty. Forge HIT, FIT, or FISH, then tap TALISMAN POUCH to load it.', '📜');
      AudioModule.playSFX('error');
      return;
    }

    pushUndo();
    const events = castTalismanOnSelection(talisman.id, sel.keys);
    if (!events.length) {
      undoStack.pop();
      const fishSweptAway = talisman.id === 'FISH' && sel.keys.some(key => {
        const { r, c } = GridMathModule.parseKey(key);
        return LevelRegistry.STAGES[stageIdx].mechanics.blocksLanding?.(board, r, c);
      });
      const reason = talisman.id === 'FISH'
        ? fishSweptAway ? 'The current would sweep the bait away. Select calm, empty water.'
          : 'FISH needs one selected empty water tile.'
        : talisman.id === 'FIT'
          ? 'FIT found no split Pearl beside your selection. In Millennium, select all 36 tiles to stitch.'
          : 'HIT found no Spirit Dome or Gold Jar in or beside your selection.';
      showToast(reason, '⚠️');
      AudioModule.playSFX('error');
      return;
    }

    consumeSelectedTalisman();
    const remaining = talismanInventory.length;
    showToast(`${meta.id} cast and consumed. ${remaining ? `${remaining} talisman(s) remain in the pouch.` : 'The pouch is now empty.'}`, meta.icon);
    awakenWinterVortex();
    renderAll();
  }

  // Directional action: board movement or horizontal word shuffling only.
  function executeActiveShift() {
    AudioModule.initIfNeeded();
    const sel = SelectionController.getSelection();
    if (!sel.keys.length) {
      showToast('Select at least one cell first!', '👆');
      AudioModule.playSFX('error');
      return;
    }

    const dirVec = ConfigModule.DIRS[moveDirIdx];

    // -----------------------------------------------------------------
    // CASE 2: Selection is on the TOP S H I F T TALISMAN RECIPE BAR
    // -----------------------------------------------------------------
    if (sel.domain === 'word') {
      pushUndo();
      const indices = sel.keys.map(Number);
      const res = VerbForgeModule.shiftLetters(indices, dirVec);
      if (!res.moved) {
        undoStack.pop();
        showToast(res.reason, '⚠️');
        AudioModule.playSFX('error');
        return;
      }
      SelectionController.setSelection('word', res.nextSelectedIndices.map(String));
      // Word-bar shuffling is a separate domain from board movement.
      // Reset the direction indicator to RIGHT after word editing.
      moveDirIdx = 0;
      AudioModule.playSFX('shift');

      if (res.activeLaw) {
        AudioModule.playSFX('forge');
        explainReadyRecipe(res.activeLaw);
      } else if (stageIdx === 0 && res.word === 'FSHIT') {
        // The first half of the two-action FISH recipe preselects its second group.
        SelectionController.setSelection('word', ['1', '2', '3']);
        showToast('The letters shift. Look closely at what they can become.', '🔤');
      } else {
        fishLawSpawned = false;
        showToast(`Word shifted: ${VerbForgeModule.getLetters().join(' ')} (no recipe formed)`, '🔤');
      }
      renderAll();
      return;
    }

    // -----------------------------------------------------------------
    // CASE 3: Meta cells are direct-tap controls, never arrow-key actions.
    // -----------------------------------------------------------------
    if (sel.domain === 'meta') {
      if (sel.keys.includes('tempo')) {
        showToast('Tempo is a direct-tap control: tap ♪ to raise, Shift+tap to lower. Arrow keys are for movement and word crafting only.', '🎵');
        return;
      }
      if (sel.keys.includes('season') || sel.keys.includes('secret')) {
        showToast('Tap the Season or 1000Y cell directly to activate it. SPACE only casts talismans.', '👆');
        return;
      }
      return;
    }

    // -----------------------------------------------------------------
    // CASE 4: Selection is on the MAIN POND BOARD
    // -----------------------------------------------------------------
    if (sel.domain === 'board') {
      const stage = LevelRegistry.STAGES[stageIdx];
      const ctx = {
        bpm: AudioModule.getBPM(),
        mechanics: stage.mechanics,
        stageGoldReward: stage.stageGoldReward,
        stitched: millenniumStitched,
        winterPassageOpen: winterSecretUnlocked,
        allowSundialMove: stage.mechanics.canMoveSundial?.(board, millenniumStitched)
      };

      // Directional input always moves/aims the selected board piece.
      // Talisman effects are never mixed into this path; SPACE casts them separately.
      const res = GridMathModule.shiftCells(board, sel.keys, dirVec, ctx);

      if (!res || !res.moved) {
        showToast(res?.blockReason || 'Nothing shifted in selection!', '⚠️');
        AudioModule.playSFX('error');
        return;
      }

      pushUndo();
      board = res.board;
      if (res.nextSelected) {
        SelectionController.setSelection('board', res.nextSelected);
      }

      // Handle Special Events
      let sfx = 'shift';
      for (const ev of res.events || []) {
        if (ev.type === 'ATE_FISH') {
          sfx = 'eat';
          showToast(`Koi grew to Size Lv.${ev.size}.${stageIdx === 0 ? ' It can push the boulder now.' : ''}`, '🐟');
        } else if (ev.type === 'DRAGON_EJECTED') {
          sfx = 'ascend';
          showToast('THE GATE CYCLES! The dragon falls out, becomes a Snake, and drops the Dragon Pearl. You take the seat, still a Koi.', '🐉');
        } else if (ev.type === 'ATE_DRAGON_PEARL') {
          sfx = 'ascend';
          showToast('The Dragon Pearl is yours. Your Koi becomes the next Golden Dragon—but the one-seat rule remains.', '✨');
        } else if (ev.type === 'GATE_UNFOLDED') {
          sfx = 'ascend';
          ascendedDragon = true;
          AudioModule.setBPMIndex(3);
          spawnBurstParticles(window.innerWidth / 2, window.innerHeight / 2, '#facc15', 60);
          if (victoryTimer) clearTimeout(victoryTimer);
          victoryTimer = setTimeout(() => { victoryTimer = null; if (ascendedDragon && stageIdx === 4) showAscensionModal(); }, 450);
          showToast('THE RULE HAS SHIFTED! One seat becomes three. Tempo surges to 152 BPM. Dragon, Snake, and Koi enter together.', '🐉');
        } else if (ev.type === 'SUNDIAL_AIMED') {
          sfx = 'shift';
          showToast(`Sundial anchored · needle aimed ${ev.facing}. Match the Winter Vision to awaken the Vortex; then arrows will move the Sundial.`, '🧭');
        } else if (ev.type === 'VORTEX_SUNDIAL_AIMED') {
          sfx = 'ascend';
          if (ev.facing === 'S' && stageIdx === 3 && winterVortexAwake && !winterSecretUnlocked) {
            winterSecretUnlocked = true;
            spawnBurstParticles(window.innerWidth / 2, 140, '#fde047', 35);
            showToast('The needle meets the notch. A thousand years rush past.', '⏳');
          } else if (ev.facing === 'S' && stageIdx === 4 && millenniumStitched) {
            ascendedDragon = true;
            for (let r = 0; r < board.length; r++) {
              for (let c = 0; c < board[0].length; c++) {
                if (board[r][c].entity?.type === 'koi') board[r][c].entity.dragon = true;
              }
            }
            spawnBurstParticles(window.innerWidth / 2, window.innerHeight / 2, '#facc15', 55);
            if (victoryTimer) clearTimeout(victoryTimer);
            victoryTimer = setTimeout(() => {
              victoryTimer = null;
              if (ascendedDragon && stageIdx === 4) showAscensionModal();
            }, 450);
            showToast('MILLENNIUM SHIFT! The Dragon Gate unfolds into three seats. Ascension!', '🐉');
          } else {
            showToast('The needle turns. The notch waits.', '🧭');
          }
        } else if (ev.type === 'SHATTER_DOME' || ev.type === 'SHATTER_JAR') {
          sfx = 'shatter';
          showToast('Shattered by a HIT talisman!', '💥');
        } else if (ev.type === 'DYED_KOI') {
          sfx = 'forge';
          showToast(ev.drops > 0 ? 'Koi gilded. One drop left for the Pearl.' : `Koi gilded to Gold Lv.${ev.gold}.`, '✨');
        } else if (ev.type === 'DYED_PEARL') {
          sfx = 'forge';
          showToast(ev.drops > 0 ? 'Pearl gilded. One drop left for the Koi.' : 'Pearl gilded. The Gold Ink Pool is empty.', '🟡');
        } else if (ev.type === 'WINTER_INK_CLEARED') {
          sfx = 'forge';
          showToast('The Golden Dragon cleared the last drop of Winter Ink.', '✨');
        } else if (ev.type === 'VORTEX_DOCKED') {
          sfx = 'forge';
          SelectionController.setSelection('board', [GridMathModule.keyOf(ev.r, ev.c)]);
          if (stageIdx === 4) {
            showToast('The Eye Vortex is open. The Gate will reveal the way forward after the array is stitched.', '🌀');
          } else {
            showToast('The Sundial settles into the ring.', '🌀');
          }
        }
      }

      AudioModule.playSFX(sfx);

      if (!!LevelRegistry.STAGES[stageIdx].next && isStageSolved()) {
        AudioModule.playSFX('ascend');
        const sName = ConfigModule.SEASONS[stageIdx].code;
        showToast(`Vision Matched! Tap the glowing [${sName}] Season cell to advance.`, '🌟');
      }
      awakenWinterVortex();
      renderAll();
    }
  }

  // Render All UI Components
  function renderAll() {
    const stage = LevelRegistry.STAGES[stageIdx];
    const solved = isStageSolved();

    // Update Top Telemetry
    document.getElementById('stage-subtitle').textContent = stage.title;
    const storyCaption = document.getElementById('story-caption');
    let koiEntity = null;
    for (const row of board) {
      for (const c of row) {
        if (c.entity?.type === 'koi' && (!koiEntity || c.entity.dragon || (!koiEntity.dragon && (c.entity.size || 1) > (koiEntity.size || 1)))) {
          koiEntity = c.entity;
        }
      }
    }
    const koiSize = koiEntity?.size || 1;
    const story = stageStory(stage, koiEntity);
    if (storyCaption.textContent !== story) {
      storyCaption.replaceChildren(...story.split(/(\bFISH\b)/).map(part => {
        if (part !== 'FISH') return document.createTextNode(part);
        const emphasis = document.createElement('strong');
        emphasis.textContent = part;
        return emphasis;
      }));
    }
    const springPrompt = document.getElementById('spring-guide');
    springPrompt.classList.toggle('hidden', stageIdx !== 0);
    if (stageIdx === 0) springPrompt.textContent = springGuide(solved, koiSize);
    let koiSizeGoal = 4;
    if (targetBoard) {
      for (const row of targetBoard) {
        for (const tile of row) {
          if (tile.entity?.type === 'koi') koiSizeGoal = tile.entity.size || 1;
        }
      }
    }
    const sizeBadge = document.getElementById('koi-size-badge');
    const sizePips = document.getElementById('koi-size-pips');
    const sizeGoal = document.getElementById('koi-size-goal');
    sizeBadge.textContent = `SIZE ${koiSize}/${koiSizeGoal}`;
    sizePips.innerHTML = Array.from({ length: 4 }, (_, i) =>
      `<span class="${i < koiSize ? 'filled' : ''}"></span>`
    ).join('');
    if (koiSize >= koiSizeGoal) {
      sizeGoal.textContent = stageIdx === 4 ? 'MAX SIZE' : 'GOAL MET';
      sizeGoal.classList.add('growth-ready');
    } else {
      const remaining = koiSizeGoal - koiSize;
      sizeGoal.textContent = `${remaining} MORE FISH`;
      sizeGoal.classList.remove('growth-ready');
    }
    document.getElementById('koi-gold-badge').textContent = koiEntity?.dragon
      ? 'GOLDEN DRAGON'
      : `Gold Lv.${koiEntity?.gold || 0}`;
    document.getElementById('bpm-badge').textContent = `${AudioModule.getBPM()} BPM`;

    // 1. Render Top Meta Bar ([Season] / [???] / [♪])
    const metaBar = document.getElementById('meta-bar');
    metaBar.innerHTML = '';

    const seasonInfo = ConfigModule.SEASONS[stage.season];
    const seasonReady = !!LevelRegistry.STAGES[stageIdx].next && solved;
    const metaItems = [
      {
        key: 'season',
        html: `<div class="flex flex-col items-center leading-none">
                 <span class="text-base">${seasonInfo.icon}</span>
                 <span class="pixel-font text-[7px] mt-1">${seasonInfo.code}</span>
               </div>`,
        bg: seasonReady ? 'bg-amber-300 ready-pulse' : 'bg-sky-100',
        title: 'Current Season Cell (Tap to activate when glowing to advance season)'
      },
      {
        key: 'secret',
        html: stageIdx === 4
          ? `<div class="flex flex-col items-center leading-none"><span class="text-base">🚪</span><span class="pixel-font text-[6px] mt-1 text-amber-950">GATE</span></div>`
          : winterSecretUnlocked
            ? `<div class="flex flex-col items-center leading-none"><span class="text-base">⏳</span><span class="pixel-font text-[6px] mt-1 text-amber-950">1000Y</span></div>`
          : `<span class="pixel-font text-[9px] text-slate-500">???</span>`,
        bg: winterSecretUnlocked && stageIdx === 3
          ? 'bg-amber-300 ready-pulse'
          : stageIdx === 4
            ? 'bg-amber-400'
            : 'bg-slate-200',
        title: stageIdx === 4 ? 'Millennium · inspect the Dragon Gate on the board' : winterSecretUnlocked ? 'Millennium Gate Unlocked! Tap to activate!' : 'Locked Mystery Epoch'
      },
      {
        key: 'tempo',
        html: `<div class="flex flex-col items-center leading-none">
                 <span class="text-base">♪</span>
                 <span class="text-[9px] font-black mt-0.5">${AudioModule.getBPM()}</span>
               </div>`,
        bg: AudioModule.getBPM() >= 132 ? 'bg-emerald-300' : 'bg-indigo-100',
        title: 'Tap to raise tempo; Shift+tap to lower. Arrow keys never change tempo. Only the Koi is slowed by the Rapid Current.'
      }
    ];

    for (const item of metaItems) {
      const el = document.createElement('div');
      el.className = `u-cell selectable-cell ${item.bg} ${SelectionController.isSelected('meta', item.key) ? 'is-selected' : ''}`;
      el.dataset.domain = 'meta';
      el.dataset.key = item.key;
      el.title = item.title;
      el.innerHTML = item.html;
      if (item.key === 'secret' && stage.key === 'winter' && winterSecretUnlocked) {
        el.tabIndex = 0;
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', 'Continue to 1000Y');
        el.addEventListener('keydown', event => {
          if (event.key !== 'Enter' || event.repeat) return;
          event.preventDefault();
          el.click();
        });
      }
      el.addEventListener('click', (ev) => {
        if (SelectionController.wasDragging()) return;
        AudioModule.initIfNeeded();
        activateMetaCell(item.key, ev);
      });
      // Touch users have no Shift key: long-press / context menu lowers tempo.
      if (item.key === 'tempo') {
        el.addEventListener('contextmenu', (ev) => {
          ev.preventDefault();
          AudioModule.initIfNeeded();
          activateMetaCell('tempo', { shiftKey: true });
        });
      }
      metaBar.appendChild(el);
    }

    // 2. Render Top Word Forge Bar (S H I F T)
    const wordBar = document.getElementById('word-bar');
    wordBar.innerHTML = '';
    const letters = VerbForgeModule.getLetters();
    const forgeSelection = SelectionController.getSelection();
    document.getElementById('word-shift-controls').classList.toggle('hidden',
      forgeSelection.domain !== 'word' || !forgeSelection.keys.length);
    letters.forEach((ch, idx) => {
      const el = document.createElement('div');
      const sel = SelectionController.isSelected('word', idx);
      el.className = `u-cell selectable-cell bg-amber-50 hover:bg-amber-100 ${sel ? 'is-selected' : ''}`;
      el.dataset.domain = 'word';
      el.dataset.key = String(idx);
      el.innerHTML = `<span class="pixel-font text-sm sm:text-base text-slate-900">${ch}</span>`;
      el.addEventListener('click', () => {
        if (SelectionController.wasDragging()) return;
        SelectionController.setSelection('word', [String(idx)]);
        AudioModule.playSFX('select');
        renderAll();
      });
      wordBar.appendChild(el);
    });

    // Talisman pouch HUD: recipes are stored, then aimed and cast by the player.
    const selectedTalisman = getSelectedTalisman();
    const selectedMeta = getSelectedTalismanMeta();
    const lawPill = document.getElementById('talisman-pouch-pill');
    const readyRecipe = VerbForgeModule.getActiveLaw();
    if (readyRecipe) {
      lawPill.className = 'flex items-center gap-2 bg-emerald-300 text-slate-950 border-2 border-slate-900 px-3 py-1.5 rounded-xl shadow-[0_2px_0_#0f172a]';
      document.getElementById('pouch-icon').textContent = readyRecipe.icon;
      document.getElementById('pouch-name').className = 'pixel-font text-[8px] text-emerald-950';
      document.getElementById('pouch-name').textContent = readyRecipe.id === 'FISH' ? 'FISH READY' : `READY TO LOAD: ${readyRecipe.id}`;
      document.getElementById('pouch-desc').className = 'text-[10px] font-extrabold text-emerald-950';
      document.getElementById('pouch-desc').textContent = readyRecipe.id === 'FISH'
        ? 'Tap marked water to drop bait'
        : 'Tap TALISMAN POUCH to load · word resets to SHIFT';
    } else if (selectedTalisman && selectedMeta) {
      lawPill.className = 'flex items-center gap-2 bg-amber-400 text-slate-950 border-2 border-slate-900 px-3 py-1.5 rounded-xl shadow-[0_2px_0_#0f172a]';
      document.getElementById('pouch-icon').textContent = selectedMeta.icon;
      document.getElementById('pouch-name').className = 'pixel-font text-[8px] text-slate-950';
      document.getElementById('pouch-name').textContent = `POUCH: ${selectedMeta.id} ×${countTalisman(selectedMeta.id)}`;
      document.getElementById('pouch-desc').className = 'text-[10px] font-extrabold text-amber-950';
      document.getElementById('pouch-desc').textContent = 'Choose board targets and press SPACE to cast';
    } else {
      lawPill.className = 'flex items-center gap-2 bg-slate-900 text-amber-300 border-2 border-amber-500/50 px-3 py-1.5 rounded-xl';
      document.getElementById('pouch-icon').textContent = '📜';
      document.getElementById('pouch-name').className = 'pixel-font text-[8px] text-amber-300';
      document.getElementById('pouch-name').textContent = 'TALISMAN POUCH: EMPTY';
      document.getElementById('pouch-desc').className = 'text-[10px] font-bold text-slate-300';
      document.getElementById('pouch-desc').textContent = 'Forge a recipe, tap TALIS to load, then choose where to cast';
    }

    // 3. Render Main Board & Target Vision Board
    const currGrid = document.getElementById('current-grid');
    document.getElementById('current-board-label').textContent = stage.boardLabel
      ? `${stage.boardLabel} (${board.length}×${board[0].length})` : 'CURRENT POND';

    renderGridCells(currGrid, board, true);

    // Persistent Sundial guidance: never leave the player guessing why it
    // cannot move or what the next required action is.
    const sundialStatus = document.getElementById('sundial-status');
    const sundialPos = (() => {
      for (let r = 0; r < board.length; r++) {
        for (let c = 0; c < board[r].length; c++) {
          if (board[r][c].entity?.type === 'sundial') return { r, c, cell: board[r][c] };
        }
      }
      return null;
    })();
    if (sundialPos && stageIdx === 3) {
      sundialStatus.classList.remove('hidden');
      sundialStatus.textContent = winterNextStep();
    } else if (stageIdx === 4) {
      sundialStatus.classList.remove('hidden');
      const gateCell = board.flat().find(tile => tile.entity?.type === 'gate');
      const seals = board.flat().filter(tile => tile.dome).length;
      if (!millenniumStitched) sundialStatus.textContent = seals
        ? `${seals} SEASON ${seals === 1 ? 'SEAL' : 'SEALS'} REMAINING` : 'SEALS BROKEN · STITCH THE ARRAY';
      else if (ascendedDragon) sundialStatus.textContent = 'THREE SEATS · RULE BROKEN';
      else if (gateCell) sundialStatus.textContent = 'HINGES FREE · INSPECT THE GATE';
      else sundialStatus.textContent = 'GATE UNFOLDED · THREE BEINGS WELCOME';
    } else {
      sundialStatus.classList.add('hidden');
      sundialStatus.textContent = '';
    }

    const targetWrap = document.getElementById('target-island-wrapper');
    if (targetBoard) {
      targetWrap.classList.remove('hidden');
      const targGrid = document.getElementById('target-grid');
      document.getElementById('target-board-label').textContent = stage.view?.targetTitle ?? 'TARGET VISION';
      renderGridCells(targGrid, targetBoard, false);
    } else {
      targetWrap.classList.add('hidden');
    }

    // SPACE is enabled only when a loaded talisman is available.
    const castButton = document.getElementById('btn-fire-shift');
    castButton.disabled = !selectedTalisman || !!readyRecipe;
    castButton.title = readyRecipe
      ? readyRecipe.id === 'FISH' ? 'Drop bait directly on a marked tile.' : 'Load the ready recipe into the pouch before casting.'
      : selectedTalisman
        ? `Cast the selected ${selectedMeta?.id || 'talisman'} on the selected board tiles (SPACE).`
        : 'SPACE only casts a loaded talisman. Forge a recipe and load it first.';

    // 4. Render the visible D-pad and the separate talisman pouch.
    // Every arrow and the pouch uses the same --cell square.
    const dialSelected = sundialPos
      && SelectionController.isSelected('board', GridMathModule.keyOf(sundialPos.r, sundialPos.c));
    const aimMode = dialSelected && sundialPos.cell.terrain === 'vortex';
    DirectionPad.render({
      aimMode, sundialSelected: dialSelected && !sundialPos.cell.dome,
      passageOpen: aimMode && winterSecretUnlocked,
      shift: triggerDirectionalShift
    });

    const dialBar = document.getElementById('dial-bar');
    dialBar.innerHTML = '';
    const pouch = document.createElement('button');
    pouch.type = 'button';
    pouch.className = `u-cell pouch-button dial-cell ${readyRecipe ? 'bg-emerald-300' : selectedMeta ? 'bg-amber-300' : 'bg-slate-100'}`;
    pouch.setAttribute('aria-label', readyRecipe ? `Load ${readyRecipe.id} talisman` : 'Talisman pouch');
    pouch.title = readyRecipe
      ? `Recipe ${readyRecipe.id} is READY. Click to load it; the word resets to SHIFT.`
      : selectedMeta
        ? `${selectedMeta.id} talisman selected. Click to cycle forward; Shift+click or mouse wheel to cycle backward/forward. Select board target(s), then press SPACE to cast.`
        : 'Pouch empty. Forge HIT, FIT, or FISH, then click here to load it.';
    pouch.innerHTML = readyRecipe
      ? `<div class="flex flex-col items-center leading-none"><span class="text-sm">${readyRecipe.icon}</span><span class="pixel-font text-[5px] mt-0.5 text-emerald-950">LOAD ${readyRecipe.id}</span><span class="text-[7px] font-black text-emerald-950">READY</span></div>`
      : selectedMeta
        ? `<div class="flex flex-col items-center leading-none"><span class="text-sm">${selectedMeta.icon}</span><span class="pixel-font text-[5px] mt-0.5 text-amber-950">${selectedMeta.id}</span><span class="text-[8px] font-black text-amber-950">×${countTalisman(selectedMeta.id)}</span></div>`
        : `<div class="flex flex-col items-center leading-none text-slate-400"><span class="text-xs">📜</span><span class="pixel-font text-[5px] mt-0.5">TALIS</span><span class="text-[7px] font-bold">EMPTY</span></div>`;
    pouch.addEventListener('click', (ev) => {
      if (SelectionController.wasDragging()) return;
      if (VerbForgeModule.getActiveLaw()) {
        loadCraftedTalisman();
        return;
      }
      if (!talismanInventory.length) {
        showToast('Talisman pouch empty. Forge HIT, FIT, or FISH, then click here to load it.', '📜');
        AudioModule.playSFX('error');
        return;
      }
      cycleTalisman(ev.shiftKey ? -1 : 1);
    });
    pouch.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      if (VerbForgeModule.getActiveLaw()) loadCraftedTalisman();
      else cycleTalisman(-1);
    });
    pouch.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      cycleTalisman(ev.deltaY >= 0 ? 1 : -1);
    }, { passive: false });
    dialBar.appendChild(pouch);
  }

  function describeTile(cell) {
    const entity = cell.entity;
    let text;
    switch (entity?.type) {
      case 'koi':
        text = entity.dragon ? 'Golden Dragon' : `Koi · Size Lv.${entity.size || 1} · Gold Lv.${entity.gold || 0}`;
        break;
      case 'gateDragon': text = 'Dragon Gate · sleeping dragon'; break;
      case 'gate': text = 'Dragon Gate'; break;
      case 'jar': text = `Gold Ink Jar · ${entity.drops} ${entity.drops === 1 ? 'drop' : 'drops'} inside`; break;
      case 'paint': text = `Gold Ink Pool · ${entity.drops} ${entity.drops === 1 ? 'drop left' : 'drops left'}`; break;
      case 'pearl': text = entity.gold ? 'Gold Pearl' : 'Pearl · ready to dye with one drop'; break;
      case 'pearlL':
      case 'pearlR': text = 'Dragon Pearl fragment'; break;
      case 'dragonPearl': text = 'Dragon Pearl'; break;
      case 'boulder': text = 'Boulder'; break;
      case 'lotus': text = 'Lotus'; break;
      case 'bait': text = 'Bait fish · swim into it to grow'; break;
      case 'snake': text = 'Snake'; break;
      case 'sundial':
        if (cell.terrain === 'vortex') text = winterSecretUnlocked
          ? 'Docked Sundial · passage open' : 'Docked Sundial · arrows turn the needle';
        else text = cell.dome ? 'Sundial' : 'Sundial · arrows move it';
        break;
      default: text = {rapid:'Rapid Current', vortex:'Spirit Vortex · fixed ring for the Sundial', gate:'Dragon Gate seat'}[cell.terrain] || 'Water';
    }
    if (!cell.dome) return text;
    return entity ? `${text} · sealed` : 'Spirit Dome';
  }

  function inspectBoardTile(gridData, r, c) {
    const cell = gridData[r][c];
    const key = GridMathModule.keyOf(r, c);
    if (key === LevelRegistry.STAGES[stageIdx].mechanics.rockBed) {
      if (!cell.entity) return 'Boulder bed · shelters the landing';
      if (cell.entity.type === 'boulder') return 'Boulder · sheltering the landing';
    }
    if (key === LevelRegistry.STAGES[stageIdx].mechanics.outlet) {
      const landing = LevelRegistry.STAGES[stageIdx].mechanics.sheltered(gridData) ? 'Sheltered landing' : 'Landing · strong current';
      return cell.entity ? `${landing} · ${describeTile(cell)}` : landing;
    }
    const landing = LevelRegistry.STAGES[stageIdx].mechanics.vortexLanding;
    if (landing?.[0] === r && landing[1] === c) {
      return cell.entity ? `Dragon Landing · ${describeTile(cell)}` : 'Dragon Landing';
    }
    return describeTile(cell);
  }

  function renderGridCells(container, gridData, interactive) {
    const focusedKey = container.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    container.innerHTML = '';
    const rows = gridData.length;
    const cols = gridData[0].length;
    container.style.setProperty('--board-rows', rows);
    container.style.setProperty('--board-cols', cols);
    const seams = LevelRegistry.STAGES[stageIdx].seams;
    const winterLanding = LevelRegistry.STAGES[stageIdx].mechanics.vortexLanding;
    const fishReady = interactive && VerbForgeModule.getActiveLaw()?.id === 'FISH';
    const inspector = document.getElementById(interactive ? 'current-inspect' : 'target-inspect');
    const selection = SelectionController.getSelection();
    const selectedKeys = interactive && selection.domain === 'board' ? selection.keys : [];
    let defaultInspection = interactive ? 'Point to or tap a tile to inspect it.' : 'Point to or tap a target piece.';
    if (selectedKeys.length === 1) {
      const {r, c} = GridMathModule.parseKey(selectedKeys[0]);
      if (gridData[r]?.[c]) defaultInspection = inspectBoardTile(gridData, r, c);
    } else if (selectedKeys.length > 1) {
      defaultInspection = `${selectedKeys.length} tiles selected`;
    }
    inspector.textContent = defaultInspection;
    const focusKey = focusedKey && selectedKeys.length === 1 ? selectedKeys[0] : focusedKey;
    let restoreFocus;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cellData = gridData[r][c];
        const key = GridMathModule.keyOf(r, c);
        const el = document.createElement('div');

        let terrainClass = 'tile-water';
        if (cellData.terrain === 'rapid') terrainClass = 'tile-rapid';
        else if (cellData.terrain === 'vortex') terrainClass = cellData.entity?.type === 'sundial' ? 'tile-vortex vortex-docked' : 'tile-vortex';
        else if (stageIdx === 3) terrainClass = 'tile-water season-3-tile';
        else if (stageIdx === 4) terrainClass = 'tile-water season-4-tile';
        if (winterLanding?.[0] === r && winterLanding[1] === c) terrainClass += ' winter-landing';
        if (key === LevelRegistry.STAGES[stageIdx].mechanics.rockBed) terrainClass += ' spring-rock-bed';
        if (key === LevelRegistry.STAGES[stageIdx].mechanics.outlet) {
          terrainClass += LevelRegistry.STAGES[stageIdx].mechanics.sheltered(gridData) ? ' spring-outlet calm' : ' spring-outlet';
        }

        // Quadrant seam styling for Stage 05 before stitching
        let seamStyle = '';
        if (seams && !millenniumStitched) {
          if (c === seams.col) seamStyle += 'margin-right: 4px;';
          if (r === seams.row) seamStyle += 'margin-bottom: 4px;';
        }

        const sel = interactive && SelectionController.isSelected('board', key);
        el.className = `u-cell ${interactive ? 'selectable-cell' : ''} ${terrainClass} ${sel ? 'is-selected' : ''}`;
        if (seamStyle) el.style.cssText = seamStyle;
        if (cellData.terrain === 'void') {
          el.classList.add('tile-void');
          el.classList.remove('selectable-cell');
          el.setAttribute('aria-hidden', 'true');
          container.appendChild(el);
          continue;
        }
        const description = inspectBoardTile(gridData, r, c);
        const fishTarget = fishReady && GridMathModule.canDropBait(gridData, r, c, LevelRegistry.STAGES[stageIdx].mechanics);
        const inspect = () => {
          inspector.textContent = fishTarget ? 'Water · drop bait here' : description;
        };
        if (interactive || cellData.entity || cellData.terrain !== 'water') {
          el.tabIndex = 0;
          el.dataset.key = key;
          el.setAttribute('role', interactive ? 'button' : 'img');
          el.setAttribute('aria-label', `${fishTarget ? 'Drop bait here' : description}, row ${r + 1}, column ${c + 1}`);
          el.addEventListener('pointerenter', inspect);
          el.addEventListener('pointerleave', () => {
            if (document.activeElement !== el) inspector.textContent = defaultInspection;
          });
          el.addEventListener('focus', inspect);
          el.addEventListener('blur', () => { inspector.textContent = defaultInspection; });
          if (key === focusKey) restoreFocus = el;
        }

        if (interactive) {
          el.dataset.domain = 'board';
          el.dataset.entityType = cellData.entity?.type || 'empty';
          el.setAttribute('aria-pressed', sel);
          if (fishTarget) el.classList.add('fish-target');
          el.addEventListener('keydown', event => {
            if (event.key !== 'Enter' || event.repeat) return;
            event.preventDefault();
            el.click();
          });
          el.addEventListener('click', () => {
            if (SelectionController.wasDragging()) return;
            if (fishTarget) {
              dropReadyFish(key, el);
              return;
            }
            if (fishReady) {
              const swept = LevelRegistry.STAGES[stageIdx].mechanics.blocksLanding?.(board, r, c);
              showToast(swept ? 'The current would sweep the bait away. Drop it on one of the marked ripples.'
                : 'FISH needs empty water. Drop bait on a marked ripple.', '🐟');
              return;
            }
            if (cellData.entity?.type === 'bait' && recentFishDrop?.key === key
              && performance.now() < recentFishDrop.until) return;
            // Clicking any board tile selects that tile cleanly instead of unexpectedly
            // launching a selected Koi across the board when trying to inspect or target a tile.
            SelectionController.setSelection('board', [key]);
            AudioModule.playSFX('select');
            renderAll();
          });
        } else {
          el.addEventListener('click', inspect);
        }

        // Keep the sprite unobstructed. Names and size live in the inspector.
        let inner = SpriteCatalog.render(cellData.entity, { stageIdx });
        if (cellData.terrain === 'vortex' && cellData.entity?.type === 'sundial') {
          inner += '<span class="vortex-mark" aria-hidden="true"></span>';
        }

        // Render Spirit Dome overlay if sealed
        if (cellData.dome) {
          const domeColors = {
            spring: 'border-emerald-300 bg-emerald-400/35',
            summer: 'border-amber-300 bg-amber-400/35',
            autumn: 'border-orange-300 bg-orange-400/35',
            winter: 'border-sky-200 bg-sky-200/45'
          };
          const dCls = domeColors[cellData.dome] || 'border-amber-300 bg-amber-300/35';
          inner += `
            <div class="absolute inset-0.5 rounded-lg border-2 ${dCls} pointer-events-none flex items-start justify-end p-0.5">
              <span class="text-[8px] leading-none">🛡️</span>
            </div>
          `;
        }

        el.innerHTML = inner;
        container.appendChild(el);
      }
    }
    restoreFocus?.focus({preventScroll: true});
  }

  // Modals
  function showHintModal() {
    const stage = LevelRegistry.STAGES[stageIdx];
    const hint = stage.hint.phases?.[winterPhase()] ?? stage.hint;
    const overlay = document.getElementById('modal-overlay');
    document.getElementById('modal-art').innerHTML = SpriteCatalog.render({ type: 'koi', size: 2, gold: 1 });
    document.getElementById('modal-title').textContent = `HINT · ${stage.title}`;
    document.getElementById('modal-body').textContent = 'Start with a clue. Ask for more only if you want it.';
    const stepsBox = document.getElementById('modal-steps');
    stepsBox.classList.remove('hidden');
    const clue = document.createElement('p');
    clue.textContent = hint.clue;
    const next = document.createElement('button');
    next.type = 'button';
    next.textContent = 'More specific hint';
    next.addEventListener('click', () => {
      const nudge = document.createElement('p');
      nudge.textContent = hint.nudge;
      next.before(nudge);
      next.textContent = 'Show full solution';
      next.addEventListener('click', () => {
        const walkthrough = document.createElement('div');
        for (const step of stage.hintSteps) {
          const line = document.createElement('div');
          line.textContent = step;
          walkthrough.append(line);
        }
        next.replaceWith(walkthrough);
      }, { once: true });
    }, { once: true });
    stepsBox.replaceChildren(clue, next);
    overlay.classList.remove('hidden');
    overlay.classList.add('flex');
  }

  function showAscensionModal() {
    const overlay = document.getElementById('modal-overlay');
    document.getElementById('modal-art').innerHTML = SpriteCatalog.render({ type: 'koi', size: 4, gold: 2, dragon: true });
    document.getElementById('modal-title').textContent = '1,000-YEAR DRAGON ASCENSION!';
    document.getElementById('modal-body').textContent =
      'The gate was never a prize for one winner. You changed its shape: one seat became a whole row. The Dragon, the Snake, and the new Koi enter together. Nothing had to be pushed out.';
    document.getElementById('modal-steps').classList.add('hidden');
    overlay.classList.remove('hidden');
    overlay.classList.add('flex');
  }

  // Ambient Seasonal Canvas Loop
  function initAmbientParticles(season) {
    particles = [];
    const count = 28;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.8 + (season === 2 ? 0.6 : 0.2),
        vy: season === 1 ? -0.3 : 0.4 + Math.random() * 0.7,
        size: season === 1 ? 10 : 5,
        season,
        burst: false
      });
    }
  }

  function startCanvasLoop() {
    const canvas = document.getElementById('bg-canvas');
    const ctx = canvas.getContext('2d');

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw subtle pixel clouds
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      const t = Date.now() * 0.015;
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 340 + t) % (canvas.width + 200)) - 100;
        const cy = 70 + i * 95;
        ctx.fillRect(cx, cy, 72, 16);
        ctx.fillRect(cx + 12, cy - 10, 44, 12);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.burst) {
          p.vy += 0.12;
          p.life -= 1;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size, p.size);
          if (p.life <= 0) particles.splice(i, 1);
          continue;
        }

        if (p.x > canvas.width + 20) p.x = -10;
        if (p.x < -20) p.x = canvas.width + 10;
        if (p.y > canvas.height + 20) p.y = -10;
        if (p.y < -20) p.y = canvas.height + 10;

        if (p.season === 0) ctx.fillStyle = '#fbcfe8'; // Spring petals
        else if (p.season === 1) ctx.fillStyle = 'rgba(254,240,138,0.6)'; // Summer sun motes
        else if (p.season === 2) ctx.fillStyle = '#ea580c'; // Autumn maple leaves
        else if (p.season === 3) ctx.fillStyle = '#ffffff'; // Winter snow
        else ctx.fillStyle = '#fde047'; // Millennium stardust

        ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
      }
      requestAnimationFrame(tick);
    }
    tick();
  }

  // Bind Keyboard & UI Buttons
  function bindEvents() {
    SelectionController.bindGlobalMarquee(renderAll);
    document.getElementById('btn-forge-left').addEventListener('click', () => triggerDirectionalShift(2));
    document.getElementById('btn-forge-right').addEventListener('click', () => triggerDirectionalShift(0));

    document.getElementById('btn-fire-shift').addEventListener('click', castSelectedTalisman);

    document.getElementById('btn-reset-word').addEventListener('click', () => {
      VerbForgeModule.resetWord();
      fishLawSpawned = false;
      if (stageIdx === 0) SelectionController.setSelection('word', ['0', '1', '2', '3']);
      AudioModule.playSFX('select');
      showToast('Word reset to S H I F T.', '🔤');
      renderAll();
    });

    document.getElementById('btn-undo').addEventListener('click', undo);
    document.getElementById('btn-restart').addEventListener('click', () => loadStage(stageIdx));
    document.getElementById('btn-hint').addEventListener('click', showHintModal);
    document.getElementById('btn-modal-close').addEventListener('click', () => {
      const overlay = document.getElementById('modal-overlay');
      overlay.classList.add('hidden');
      overlay.classList.remove('flex');
    });

    document.getElementById('btn-mute').addEventListener('click', (e) => {
      const isMuted = AudioModule.toggleMute();
      e.currentTarget.textContent = isMuted ? '🔇' : '🔊';
    });

    // Touch Swipe Support on Current Island for Mobile Zero-Friction Shifting
    const currentIsland = document.getElementById('current-island');
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartedOnKoi = false;
    currentIsland.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        const koiCell = e.target.closest('#current-grid [data-entity-type="koi"]');
        touchStartedOnKoi = !!koiCell;
        if (koiCell) {
          // Select the Koi before the swipe is applied; the following render
          // may replace the touched DOM node before the synthetic click fires.
          SelectionController.setSelection('board', [koiCell.dataset.key]);
        }
      }
    }, { passive: true });
    currentIsland.addEventListener('touchend', (e) => {
      if (touchStartedOnKoi && e.changedTouches.length === 1) {
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 26) {
          const dirIdx = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
          triggerDirectionalShift(dirIdx);
        }
      }
      touchStartedOnKoi = false;
    }, { passive: true });

    window.addEventListener('keydown', (e) => {
      const modalOverlay = document.getElementById('modal-overlay');
      const modalOpen = modalOverlay && !modalOverlay.classList.contains('hidden');
      if (modalOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          modalOverlay.classList.add('hidden');
          modalOverlay.classList.remove('flex');
          return;
        }
        // Never let game shortcuts fire behind a modal. Preserve native Space
        // activation only when a real modal button itself has keyboard focus.
        if (e.code === 'Space') {
          if (e.target && e.target.closest && e.target.closest('#modal-overlay button')) return;
          e.preventDefault();
          return;
        }
        if (['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','d','D','s','S','a','A','w','W','[',']','z','Z','r','R'].includes(e.key)) {
          e.preventDefault();
          return;
        }
      }
      if (e.code === 'Space') {
        if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        e.preventDefault();
        if (e.repeat) return;
        castSelectedTalisman();
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        triggerDirectionalShift(0);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        triggerDirectionalShift(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        triggerDirectionalShift(2);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        triggerDirectionalShift(3);
      } else if (e.key === '[') {
        cycleTalisman(-1);
      } else if (e.key === ']') {
        cycleTalisman(1);
      } else if (e.key === 'z' || e.key === 'Z') {
        undo();
      } else if (e.key === 'r' || e.key === 'R') {
        loadStage(stageIdx);
      }
    });
  }

  function init() {
    bindEvents();
    startCanvasLoop();
    const key = BUILD.developerMode ? new URLSearchParams(window.location.search).get('stage') : null;
    loadStage(LevelRegistry.find(key)?.id ?? 0);
  }

  // Expose controlled hooks for Dev Backdoor
  function devJumpStage(key) {
    const stage = typeof key === 'string' ? LevelRegistry.find(key) : LevelRegistry.STAGES[key];
    if (stage) loadStage(stage.id);
  }
  function devMaxKoi() {
    for (const row of board) {
      for (const c of row) {
        if (c.entity?.type === 'koi') {
          c.entity.size = 4;
          c.entity.gold = 2;
        }
      }
    }
    AudioModule.setBPMIndex(3);
    showToast('DEV: Koi maxed to Size Lv.4, Gold Lv.2, 152 BPM!', '⚡');
    renderAll();
  }

  function devDebug() {
    return { stageIdx, stageKey: LevelRegistry.STAGES[stageIdx].key, board: GridMathModule.cloneBoard(board), selection: SelectionController.getSelection(), bpm: AudioModule.getBPM(), flags: { winterVortexAwake, winterSecretUnlocked, millenniumStitched, ascendedDragon }, solved: isStageSolved(), letters: VerbForgeModule.getLetters(), activeLaw: VerbForgeModule.getActiveLaw()?.id || null, inventory: [...talismanInventory] };
  }
  return BUILD.developerMode ? { init, devJumpStage, devMaxKoi, devDebug } : { init };
})();
