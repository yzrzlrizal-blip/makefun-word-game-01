// sound.js — tiny WebAudio blips for Letterfall. No audio files, no network:
// every sound is an oscillator shaped by a gain envelope, made on the fly.
// Sounds only start after the player has interacted with the page, so the
// AudioContext is created lazily on the first call.

let audioCtx = null;
let muted = false;

/** Create (or reuse) the shared AudioContext. Returns null when audio is unavailable. */
function context() {
  if (muted) return null;
  try {
    if (!audioCtx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
    }
    if (audioCtx.state === "suspended") void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

/** Play one short tone: a sine/triangle blip that fades out. */
function blip(freq, seconds, type = "sine", volume = 0.12, when = 0) {
  const ctx = context();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  } catch {
    // A sound that cannot play is never worth breaking the game over.
  }
}

/** A soft click when a tile is picked. Pitch rises with the selection length. */
export function playSelect(step = 0) {
  blip(520 + step * 40, 0.07, "triangle", 0.08);
}

/** A low buzz when a word is not in the dictionary. */
export function playInvalid() {
  blip(140, 0.18, "sawtooth", 0.07);
  blip(110, 0.22, "sawtooth", 0.06, 0.06);
}

/** A rising arpeggio when a word scores. Golden words get a sparkle on top. */
export function playScore(golden = false) {
  blip(523, 0.09, "triangle", 0.1);
  blip(659, 0.09, "triangle", 0.1, 0.07);
  blip(784, 0.14, "triangle", 0.1, 0.14);
  if (golden) {
    blip(1047, 0.18, "sine", 0.08, 0.2);
    blip(1319, 0.22, "sine", 0.06, 0.26);
  }
}

/** A short fanfare when the combo multiplier steps up. */
export function playCombo() {
  blip(392, 0.08, "triangle", 0.09);
  blip(523, 0.08, "triangle", 0.09, 0.06);
  blip(659, 0.12, "triangle", 0.09, 0.12);
}

/** A descending line for game over. */
export function playGameOver() {
  blip(392, 0.16, "triangle", 0.1);
  blip(330, 0.16, "triangle", 0.1, 0.14);
  blip(262, 0.3, "triangle", 0.1, 0.28);
}

/** A tile landing with a soft thock. */
export function playDrop() {
  blip(220, 0.05, "sine", 0.05);
}

/** Toggle sound on/off. Returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** Whether sound is currently muted. */
export function isMuted() {
  return muted;
}
