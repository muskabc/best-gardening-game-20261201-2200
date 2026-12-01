// Tiny WebAudio synth for garden sounds: no audio files, no network.
// Each effect is a short oscillator phrase; the context starts lazily
// on the first user gesture so browsers never block it.
let ctx = null;

function ensureCtx() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export function playSound(name) {
  switch (name) {
    case 'plant':
      tone(320, 0.12, 'triangle', 0.12, 520);
      break;
    case 'water':
      tone(700, 0.28, 'sine', 0.1, 240);
      setTimeout(() => tone(880, 0.2, 'sine', 0.07, 300), 60);
      break;
    case 'harvest':
      tone(523, 0.12, 'triangle', 0.12);
      setTimeout(() => tone(784, 0.16, 'triangle', 0.12), 80);
      break;
    case 'sell':
    case 'order':
      tone(988, 0.1, 'square', 0.06);
      setTimeout(() => tone(1319, 0.14, 'square', 0.06), 70);
      break;
    case 'buy':
      tone(659, 0.1, 'square', 0.06, 880);
      break;
    case 'shovel':
      tone(180, 0.14, 'triangle', 0.12, 110);
      break;
    case 'refill':
      tone(440, 0.2, 'sine', 0.09, 660);
      break;
    case 'dayend':
      tone(392, 0.3, 'sine', 0.1, 262);
      break;
    case 'blocked':
      tone(160, 0.12, 'square', 0.05);
      break;
    default:
      break;
  }
}
