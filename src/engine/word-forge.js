const VerbForgeModule = (() => {
  const BASE_WORD = ['S', 'H', 'I', 'F', 'T'];
  let letters = [...BASE_WORD];

  function getLetters() {
    return [...letters];
  }

  function setLetters(arr) {
    letters = [...arr];
  }

  function resetWord() {
    letters = [...BASE_WORD];
  }

  function getActiveLaw() {
    return ConfigModule.LIVE_LAWS[letters.join('')] || null;
  }

  function shiftLetters(selectedIndices, dirVec) {
    if (dirVec.dx === 0) {
      return { moved: false, reason: 'Letters on the Word Bar only SHIFT horizontally (→ or ←)!' };
    }
    const picked = [...new Set(selectedIndices.map(Number))].sort((a, b) => a - b);
    if (!picked.length || picked.some((i) => !Number.isInteger(i) || i < 0 || i >= letters.length)) {
      return { moved: false, reason: 'Select one letter or one continuous group of letters.' };
    }
    for (let i = 1; i < picked.length; i++) {
      if (picked[i] !== picked[i - 1] + 1) {
        return { moved: false, reason: 'Select one letter or one continuous group of letters.' };
      }
    }

    const next = [...letters];
    const first = picked[0];
    const last = picked[picked.length - 1];
    let nextSelectedIndices = picked;

    if (picked.length === 1) {
      const target = first + dirVec.dx;
      if (target < 0 || target >= letters.length) {
        return { moved: false, reason: 'The Word Bar edge blocks this letter. SHIFT it the other way.' };
      }
      [next[first], next[target]] = [next[target], next[first]];
      nextSelectedIndices = [target];
    } else {
      // A selected run turns as one little word-wheel. This gives the FISH
      // recipe its two intentional stages: SHIFT -> FSHIT -> FISHT.
      const segment = next.slice(first, last + 1);
      const shifted = dirVec.dx > 0
        ? [segment[segment.length - 1], ...segment.slice(0, -1)]
        : [...segment.slice(1), segment[0]];
      next.splice(first, segment.length, ...shifted);
    }

    letters = next;
    const wordStr = letters.join('');
    const activeLaw = ConfigModule.LIVE_LAWS[wordStr] || null;
    return {
      moved: true,
      word: wordStr,
      activeLaw,
      nextSelectedIndices
    };
  }

  return { getLetters, setLetters, resetWord, getActiveLaw, shiftLetters };
})();
