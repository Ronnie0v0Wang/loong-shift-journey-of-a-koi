const DirectionPad = {
  render({ aimMode, sundialSelected, passageOpen, shift }) {
    const directionPad = document.getElementById('direction-pad');
    const focusedDirection = directionPad.contains(document.activeElement)
      ? document.activeElement.dataset.direction : null;
    directionPad.innerHTML = '';
    directionPad.classList.toggle('aim-mode', !!aimMode);
    let modeLabel = sundialSelected ? 'Move Sundial' : 'Move';
    if (aimMode) modeLabel = passageOpen ? 'Passage open' : 'Aim needle';
    document.getElementById('direction-mode').textContent = modeLabel;
    directionPad.setAttribute('aria-label', modeLabel);
    const directionDefs = [
      { key: 'U', index: 3, arrow: '↑', label: 'UP', row: 1, col: 2, input: 'ArrowUp / W' },
      { key: 'L', index: 2, arrow: '←', label: 'LEFT', row: 2, col: 1, input: 'ArrowLeft / A' },
      { key: 'D', index: 1, arrow: '↓', label: 'DOWN', row: 2, col: 2, input: 'ArrowDown / S' },
      { key: 'R', index: 0, arrow: '→', label: 'RIGHT', row: 2, col: 3, input: 'ArrowRight / D' }
    ];
    for (const d of directionDefs) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'u-cell direction-button bg-sky-100 hover:bg-sky-200';
      button.style.gridRow = String(d.row);
      button.style.gridColumn = String(d.col);
      button.dataset.direction = d.key;
      button.disabled = passageOpen;
      button.setAttribute('aria-label', aimMode ? `Aim Sundial ${d.label}` : `Move ${d.label}`);
      button.title = aimMode ? `Aim the Sundial ${d.label.toLowerCase()} (${d.input})`
        : `${d.label}: click or press ${d.input} to move the selected board piece, or shift selected letters horizontally.`;
      button.innerHTML = `<span class="text-xl sm:text-2xl font-black">${d.arrow}</span>`;
      button.addEventListener('click', () => shift(d.index));
      directionPad.appendChild(button);
      if (focusedDirection === d.key && !button.disabled) button.focus({ preventScroll:true });
    }

  }
};
