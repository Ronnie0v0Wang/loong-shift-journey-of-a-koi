const AudioModule = (() => {
  let started = false;
  let muted = false;
  let bpmIndex = 0;
  let step = 0;
  let leadSynth, bassSynth, drumSynth, sfxSynth;

  // C Major Pentatonic notes across octaves
  const LEAD_NOTES = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'A5', 'G5', 'E5', 'D5', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5'];
  const BASS_NOTES = ['C3', null, 'G2', null, 'A2', null, 'E2', null, 'F2', null, 'C3', null, 'G2', null, 'G2', null];

  function syncTailWag() {
    const bpm = ConfigModule.BPM_LEVELS[bpmIndex];
    const dur = (60 / bpm).toFixed(3) + 's';
    document.documentElement.style.setProperty('--wag-dur', dur);
  }

  async function initIfNeeded() {
    if (started || typeof Tone === 'undefined') return;
    try {
      await Tone.start();
      leadSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.01, decay: 0.18, sustain: 0.1, release: 0.3 }
      }).toDestination();
      leadSynth.volume.value = -12;

      bassSynth = new Tone.Synth({
        oscillator: { type: 'sine' },
        envelope: { attack: 0.02, decay: 0.25, sustain: 0.2, release: 0.4 }
      }).toDestination();
      bassSynth.volume.value = -14;

      drumSynth = new Tone.MembraneSynth({
        pitchDecay: 0.03,
        octaves: 3,
        envelope: { attack: 0.001, decay: 0.15, sustain: 0 }
      }).toDestination();
      drumSynth.volume.value = -16;

      sfxSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'square' },
        envelope: { attack: 0.005, decay: 0.1, sustain: 0.05, release: 0.15 }
      }).toDestination();
      sfxSynth.volume.value = -11;

      Tone.Transport.bpm.value = ConfigModule.BPM_LEVELS[bpmIndex];
      Tone.Transport.scheduleRepeat((time) => {
        if (muted) return;
        const s = step % 16;
        // Tier 0 (84+): Gentle Pentatonic Plucks
        const note = LEAD_NOTES[s];
        if (note && (bpmIndex >= 1 || s % 2 === 0)) {
          leadSynth.triggerAttackRelease(note, '16n', time);
        }
        // Tier 1 (108+): Warm Bassline enters
        if (bpmIndex >= 1 && BASS_NOTES[s]) {
          bassSynth.triggerAttackRelease(BASS_NOTES[s], '8n', time);
        }
        // Tier 2 (132+): Driving Percussion unlocks Rapids
        if (bpmIndex >= 2 && (s % 4 === 0 || (bpmIndex >= 3 && s % 2 === 0))) {
          drumSynth.triggerAttackRelease(s % 4 === 0 ? 'C2' : 'G2', '16n', time);
        }
        // Tier 3 (152): Heroic High Octave Arpeggio
        if (bpmIndex >= 3 && s % 2 === 1 && note) {
          leadSynth.triggerAttackRelease(note.replace('5', '6'), '32n', time);
        }
        step++;
      }, '8n');

      Tone.Transport.start();
      started = true;
    } catch (e) {
      // Graceful fallback if audio blocked
    }
  }

  function getBPM() {
    return ConfigModule.BPM_LEVELS[bpmIndex];
  }

  function getBPMIndex() {
    return bpmIndex;
  }

  function setBPMIndex(idx) {
    bpmIndex = ((idx % ConfigModule.BPM_LEVELS.length) + ConfigModule.BPM_LEVELS.length) % ConfigModule.BPM_LEVELS.length;
    syncTailWag();
    if (started && typeof Tone !== 'undefined') {
      Tone.Transport.bpm.rampTo(getBPM(), 0.25);
    }
    return getBPM();
  }

  function cycleTempo(delta = 1) {
    return setBPMIndex(bpmIndex + delta);
  }

  function toggleMute() {
    muted = !muted;
    if (typeof Tone !== 'undefined') {
      Tone.Destination.mute = muted;
    }
    return muted;
  }

  function playSFX(type) {
    initIfNeeded();
    if (muted || !sfxSynth) return;
    const now = Tone.now();
    if (type === 'select') sfxSynth.triggerAttackRelease('E5', '32n', now);
    else if (type === 'shift') sfxSynth.triggerAttackRelease(['C5', 'G5'], '16n', now);
    else if (type === 'shatter') sfxSynth.triggerAttackRelease(['C4', 'D#4', 'F#4'], '16n', now);
    else if (type === 'forge') sfxSynth.triggerAttackRelease(['C5', 'E5', 'G5', 'C6'], '16n', now);
    else if (type === 'eat') sfxSynth.triggerAttackRelease(['G5', 'C6'], '16n', now);
    else if (type === 'error') sfxSynth.triggerAttackRelease(['F3', 'E3'], '16n', now);
    else if (type === 'ascend') {
      ['C5', 'E5', 'G5', 'B5', 'C6', 'E6', 'G6'].forEach((n, i) => {
        sfxSynth.triggerAttackRelease(n, '16n', now + i * 0.08);
      });
    }
  }

  syncTailWag();
  return { initIfNeeded, getBPM, getBPMIndex, setBPMIndex, cycleTempo, toggleMute, playSFX };
})();
