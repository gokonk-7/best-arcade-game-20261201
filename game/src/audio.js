// WebAudio synth sounds for LUMEN DRIFT. Every sound is generated in code
// with oscillators — no audio files, no network. M toggles mute.

export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.22;
    master.connect(context.destination);
    return context;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') {
      if (ctx) void ctx.resume();
      return;
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function pickup(combo) {
    const base = 520 + Math.min(combo, 20) * 18;
    tone(base, 0.12, 'sine', 0.5);
    tone(base * 1.5, 0.14, 'sine', 0.3);
  }

  function riskPickup(combo) {
    const base = 660 + Math.min(combo, 20) * 18;
    tone(base, 0.1, 'triangle', 0.5);
    tone(base * 1.25, 0.1, 'triangle', 0.4);
    tone(base * 1.5, 0.16, 'sine', 0.35);
  }

  function nearMiss() {
    tone(880, 0.07, 'square', 0.12, 1320);
  }

  function dash() {
    tone(240, 0.16, 'sawtooth', 0.22, 720);
  }

  function hit() {
    tone(160, 0.35, 'sawtooth', 0.5, 40);
    tone(90, 0.3, 'square', 0.3, 30);
  }

  function waveUp() {
    tone(392, 0.12, 'triangle', 0.35);
    setTimeout(() => tone(523, 0.12, 'triangle', 0.35), 110);
    setTimeout(() => tone(659, 0.2, 'triangle', 0.35), 220);
  }

  function storm() {
    tone(110, 0.4, 'sawtooth', 0.35, 55);
    tone(220, 0.3, 'square', 0.15, 440);
  }

  function gameOver() {
    tone(330, 0.25, 'triangle', 0.4, 220);
    setTimeout(() => tone(262, 0.25, 'triangle', 0.4, 175), 240);
    setTimeout(() => tone(196, 0.5, 'triangle', 0.4, 98), 480);
  }

  function start() {
    tone(523, 0.1, 'sine', 0.4);
    setTimeout(() => tone(784, 0.16, 'sine', 0.4), 100);
  }

  function unlock() {
    ensure();
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return { pickup, riskPickup, nearMiss, dash, hit, waveUp, storm, gameOver, start, unlock, toggleMute, isMuted };
}
