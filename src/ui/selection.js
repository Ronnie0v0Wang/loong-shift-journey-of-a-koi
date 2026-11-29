const SelectionController = (() => {
  // domain: 'board' | 'word' | 'meta'
  let domain = 'board';
  let keys = new Set(['0,0']);
  let isDragging = false;

  function setSelection(newDomain, newKeys) {
    domain = newDomain;
    keys = new Set(newKeys);
  }

  function getSelection() {
    return { domain, keys: Array.from(keys) };
  }

  function isSelected(d, k) {
    return domain === d && keys.has(String(k));
  }

  function bindGlobalMarquee(onSelectionChanged) {
    const box = document.getElementById('marquee-box');
    let activePointerId = null;
    let cancelledPointerId = null;
    let clickReset;
    window.addEventListener('pointerup', ev => {
      if (ev.pointerId !== cancelledPointerId) return;
      cancelledPointerId = null;
      clickReset = setTimeout(() => { isDragging = false; }, 50);
    });

    window.addEventListener('pointerdown', (e) => {
      AudioModule.initIfNeeded();
      if (e.button !== 0 || activePointerId !== null) return;
      clearTimeout(clickReset);
      cancelledPointerId = null;
      isDragging = false;
      if (e.target.closest('button') || e.target.closest('#modal-overlay')) return;
      // Touch swipes that begin on the Koi are reserved for swimming.
      // Touch drags starting anywhere else remain available for marquee selection.
      if (e.pointerType === 'touch' && e.target.closest('[data-entity-type="koi"]')) return;

      const startX = e.clientX;
      const startY = e.clientY;
      activePointerId = e.pointerId;
      let dragDomain = e.target.closest('.selectable-cell')?.dataset.domain;
      let previewCells = [];

      const cleanup = (waitForClick = false) => {
        if (waitForClick) cancelledPointerId = activePointerId;
        activePointerId = null;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onPointerCancel);
        window.removeEventListener('blur', onCancel);
        window.removeEventListener('keydown', onKeyDown);
        box.style.display = 'none';
        previewCells.forEach(cell => cell.classList.remove('marquee-preview'));
        if (isDragging && !waitForClick) clickReset = setTimeout(() => { isDragging = false; }, 50);
      };
      const onCancel = () => cleanup();
      const onPointerCancel = ev => {
        if (ev.pointerId === activePointerId) cleanup();
      };
      const onKeyDown = ev => {
        if (ev.key !== 'Escape' || !isDragging) return;
        ev.preventDefault();
        cleanup(true);
      };

      const onMove = (ev) => {
        if (ev.pointerId !== activePointerId) return;
        const dx = Math.abs(ev.clientX - startX);
        const dy = Math.abs(ev.clientY - startY);
        if (!isDragging && (dx > 7 || dy > 7)) {
          isDragging = true;
          box.style.display = 'block';
        }
        if (isDragging) {
          const left = Math.min(startX, ev.clientX);
          const top = Math.min(startY, ev.clientY);
          const width = Math.abs(ev.clientX - startX);
          const height = Math.abs(ev.clientY - startY);
          box.style.left = left + 'px';
          box.style.top = top + 'px';
          box.style.width = width + 'px';
          box.style.height = height + 'px';

          // Preview only; keep the committed selection until pointerup.
          const rect = { left, top, right: left + width, bottom: top + height };
          const hits = Array.from(document.querySelectorAll('.selectable-cell')).filter(el => {
            const r = el.getBoundingClientRect();
            return !(r.right < rect.left || r.left > rect.right || r.bottom < rect.top || r.top > rect.bottom);
          });
          if (!dragDomain) dragDomain = hits[0]?.dataset.domain;
          previewCells.forEach(cell => cell.classList.remove('marquee-preview'));
          previewCells = hits.filter(cell => cell.dataset.domain === dragDomain);
          previewCells.forEach(cell => cell.classList.add('marquee-preview'));
        }
      };

      const onUp = (ev) => {
        if (ev.pointerId !== activePointerId) return;
        const releaseDomain = document.elementFromPoint(ev.clientX, ev.clientY)
          ?.closest('.selectable-cell')?.dataset.domain;
        const newKeys = previewCells.map(cell => cell.dataset.key);
        cleanup();
        if (isDragging && newKeys.length && (!releaseDomain || releaseDomain === dragDomain)) {
          setSelection(dragDomain, newKeys);
          AudioModule.playSFX('select');
          onSelectionChanged();
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onPointerCancel);
      window.addEventListener('blur', onCancel);
      window.addEventListener('keydown', onKeyDown);
    });
  }

  return { setSelection, getSelection, isSelected, bindGlobalMarquee, wasDragging: () => isDragging };
})();
