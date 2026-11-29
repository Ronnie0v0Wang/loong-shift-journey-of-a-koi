const DirectionPad = {
  render({ aimMode, directionsByPond, shift }) {
    const directionPad = document.getElementById('direction-pad');
    directionPad.innerHTML = '';
    directionPad.classList.toggle('aim-mode', !!aimMode);
    const winterSlot = document.getElementById('winter-direction-slot');
    const footerSlot = document.getElementById('footer-direction-slot');
    const directionControls = document.getElementById('direction-controls');
    const directionSlot = directionsByPond ? winterSlot : footerSlot;
    if (directionControls.parentElement !== directionSlot) directionSlot.append(directionControls);
    winterSlot.classList.toggle('hidden', !directionsByPond);
    footerSlot.classList.toggle('hidden', directionsByPond);
    document.getElementById('direction-mode').textContent = aimMode ? 'AIM' : 'MOVE';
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
      button.setAttribute('aria-label', aimMode ? `Aim Sundial ${d.label}` : `Move ${d.label}`);
      button.title = aimMode ? `Aim the Sundial ${d.label.toLowerCase()} (${d.input})`
        : `${d.label}: click or press ${d.input} to move the selected board piece, or shift selected letters horizontally.`;
      button.innerHTML = `<span class="text-xl sm:text-2xl font-black">${d.arrow}</span>`;
      button.addEventListener('click', () => shift(d.index));
      directionPad.appendChild(button);
    }

  }
};
