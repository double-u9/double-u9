// All sound is made here, live: no recordings. Off until the visitor turns it on.
let A, out, on = false, amb, pad, noiseB, cur = null;
const ROOM = { // root note, chord steps, colour of the pad, tempo of the small motif (0 = none)
  home: [220, [0, 7, 12, 16], 'triangle', .9], radiohead: [146.8, [0, 3, 7, 14], 'sawtooth', 1.4], vi: [174.6, [0, 5, 7, 12], 'triangle', 1.8], checkmate: [130.8, [0, 7, 10, 15], 'sine', .7],
  legal: [164.8, [0, 3, 7, 10], 'triangle', .5], nova: [261.6, [0, 4, 7, 11], 'sine', 1.6], kino: [196, [0, 4, 9, 14], 'triangle', 1.1], pulse: [110, [0, 7, 12, 19], 'sawtooth', 2.4], texture: [207.6, [0, 5, 10, 14], 'sine', 1.0], signal: [123.5, [0, 3, 10, 12], 'triangle', .6]
};
const hz = (r, s) => r * Math.pow(2, s / 12);
function make() {
  A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = 0; const c = A.createDynamicsCompressor(); out.connect(c); c.connect(A.destination);
  noiseB = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noiseB.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .96 + (Math.random() * 2 - 1) * .12; d[i] = l; }
  amb = A.createGain(); amb.gain.value = .10; const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320; const n = A.createBufferSource(); n.buffer = noiseB; n.loop = true; n.connect(f); f.connect(amb); amb.connect(out); n.start();
}
function tone(f, t, d, v = .1, type = 'sine', to = out) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g); g.connect(to); o.start(t); o.stop(t + d + .05); return o; }
function air(t, d, v, f0, f1, type = 'bandpass') { const n = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); n.buffer = noiseB; n.loop = true; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .35); g.gain.linearRampToValueAtTime(0, t + d); n.connect(f); f.connect(g); g.connect(out); n.start(t); n.stop(t + d); }
function stopPad() { if (!pad) return; const p = pad; pad = null; clearInterval(p.id); p.g.gain.setTargetAtTime(0, A.currentTime, .35); setTimeout(() => { p.o.forEach(o => o.stop()); p.g.disconnect(); }, 2200); }
function startPad(id) {
  stopPad(); const R = ROOM[id]; if (!R) return; const g = A.createGain(), f = A.createBiquadFilter(), o = []; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0; g.gain.setTargetAtTime(1, A.currentTime, .8); f.connect(g); g.connect(out);
  R[1].forEach((s, i) => [-3, 4].forEach(dt => { const q = A.createOscillator(), v = A.createGain(); q.type = R[2]; q.frequency.value = hz(R[0], s) / (i ? 1 : 2); q.detune.value = dt; v.gain.value = R[2] === 'sawtooth' ? .010 : .020; q.connect(v); v.connect(f); q.start(); o.push(q); }));
  let n = 0; const id2 = setInterval(() => { if (!on || document.hidden) return; const s = R[1][[0, 2, 1, 3, 2, 1][n % 6]]; if (n % 8 < 6) tone(hz(R[0], s + 12), A.currentTime + .02, 1.1, .030, 'sine', g); n++; }, 1000 / R[3] / 1.4); pad = { g, o, id: id2 };
}
export const audio = {
  wake() { if (on && A.state !== 'running') A.resume(); },
  toggle() { if (!A) make(); on = !on; A.resume(); out.gain.setTargetAtTime(on ? .8 : 0, A.currentTime, .12); if (on) startPad(cur); else stopPad(); return on; },
  depart() { if (!on) return; const t = A.currentTime + .02; stopPad(); tone(659.3, t, .9, .10, 'triangle'); tone(523.3, t + .22, 1.1, .10, 'triangle'); air(t + .3, .8, .5, 900, 300);
    const o = A.createOscillator(), f = A.createBiquadFilter(), g = A.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; o.frequency.setValueAtTime(48, t + 1); o.frequency.exponentialRampToValueAtTime(190, t + 2.3); o.frequency.exponentialRampToValueAtTime(52, t + 3.8); g.gain.setValueAtTime(0, t + .9); g.gain.linearRampToValueAtTime(.085, t + 1.8); g.gain.linearRampToValueAtTime(0, t + 3.9); o.connect(f); f.connect(g); g.connect(out); o.start(t + .9); o.stop(t + 4); air(t + 1, 2.8, .9, 260, 900, 'lowpass'); },
  arrive() { if (!on) return; const t = A.currentTime + .02; air(t, .7, .45, 1600, 500); tone(523.3, t + .05, .9, .08, 'triangle'); tone(784, t + .25, 1.3, .08, 'triangle'); },
  place(id) { cur = id; if (on) startPad(id); }
};
document.addEventListener('visibilitychange', () => { if (A && on) document.hidden ? A.suspend() : A.resume(); });
