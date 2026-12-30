// Every sound here is made live in the browser: no recordings, no samples of anybody's music.
// Ten short original pieces, one per stop, written for this line. Off until the visitor turns sound on.
let A, out, master, train, wet, on = false, cur = null, live = [], timer = 0, hall, noise, B = {};
const hz = m => 440 * Math.pow(2, (m - 69) / 12), rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/* ---- instruments: each is one computed waveform, played at any pitch ---- */
function wave(sec, f) { const n = Math.floor(A.sampleRate * sec), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); f(d, n, A.sampleRate); let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(d[i])); const e = Math.min(n, 900); for (let i = 0; i < n; i++) d[i] *= .9 / p * Math.min(1, (n - i) / e); return b; }
const string = (sec, damp, bright, pick = .18) => wave(sec, (d, n, r) => { const N = Math.round(r / 220), q = new Float32Array(N); let l = 0; for (let i = 0; i < N; i++) { l += (rnd(i + N * bright) * 2 - 1 - l) * bright; q[i] = l; } const c = q.slice(), k = Math.floor(N * pick); for (let i = 0; i < N; i++) q[i] = c[i] - c[(i + k) % N] * .8; let y = 0; for (let i = 0; i < n; i++) { const j = i % N, v = q[j]; d[i] = v; q[j] = (v * .5 + q[(j + 1) % N] * .5) * damp; y = v; } });
const parts = (sec, P) => wave(sec, (d, n, r) => { for (const [f, a, t] of P) { const w = 2 * Math.PI * 220 * f / r; for (let i = 0; i < n; i++) d[i] += a * Math.sin(w * i) * Math.exp(-i / r / t) * Math.min(1, i / 60); } });
const INS = {
  oud: () => string(2.2, .9935, .42, .12), gtr: () => string(3, .9975, .75, .22), harp: () => string(3, .9965, .34, .5), pizz: () => string(.7, .972, .5, .3), sant: () => string(1.6, .991, .95, .08),
  piano: () => parts(2.6, [[1, 1, .9], [2.002, .55, .6], [3.006, .32, .42], [4.013, .18, .3], [5.02, .10, .22], [6.04, .06, .16], [7.06, .04, .1], [.998, .4, 1.1]]),
  epn: () => parts(2.6, [[1, 1, 1], [2, .18, .7], [3, .05, .3], [7.1, .12, .10], [14.2, .05, .04]]), mar: () => parts(.9, [[1, 1, .26], [3.93, .28, .07], [9.2, .08, .025]]),
  bell: () => parts(3.2, [[1, 1, 1.3], [2.76, .4, .7], [5.4, .22, .35], [8.9, .08, .15]]), clank: () => parts(.7, [[1, .7, .10], [1.52, .8, .14], [2.31, .7, .17], [3.17, .5, .12], [4.73, .5, .09], [6.4, .3, .05]]),
};
/* one shared panner per side and piece, so a dense pattern stays cheap */
function side(b, pan) { const k = Math.round(pan * 5), m = b.sides || (b.sides = {}); if (!m[k]) { m[k] = A.createStereoPanner(); m[k].pan.value = k / 5; m[k].connect(b); } return m[k]; }
function hit(b, i, t, m, v = .3, dur = 9, pan = 0) { const s = A.createBufferSource(), g = A.createGain(); s.buffer = B[i] || (B[i] = INS[i]()); s.playbackRate.value = Math.pow(2, (m - 57) / 12); g.gain.setValueAtTime(v, t); if (dur < 9) g.gain.setTargetAtTime(0, t + dur, .07); s.connect(g); g.connect(pan ? side(b, pan) : b); s.start(t); s.stop(t + Math.min(dur < 9 ? dur + .5 : 2.4, 2.4)); }
/* held notes: two slightly apart oscillators behind a soft filter */
function hold(b, t, m, dur, v = .05, type = 'sawtooth', cut = 900, atk = .3, vib = 0) { const g = A.createGain(), f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cut * .6, t); f.frequency.linearRampToValueAtTime(cut, t + atk * 1.4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.setValueAtTime(v, t + Math.max(atk, dur - .1)); g.gain.linearRampToValueAtTime(0, t + dur + atk * .8 + .08); for (const c of [-5, 5]) { const o = A.createOscillator(); o.type = type; o.frequency.value = hz(m); o.detune.value = c; if (vib) { const l = A.createOscillator(), k = A.createGain(); l.frequency.value = 5.2; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(vib, t + .35); l.connect(k); k.connect(o.detune); l.start(t); l.stop(t + dur + atk + .2); } o.connect(f); o.start(t); o.stop(t + dur + atk * .8 + .12); } f.connect(g); g.connect(b); }
function low(b, t, m, dur, v = .2, type = 'triangle', cut = 500) { hold(b, t, m, dur, v * .5, type, cut, .012); }
function thump(b, t, v = .5, f0 = 130, f1 = 46, d = .26) { const o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + .09); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(b); o.start(t); o.stop(t + d); }
function hiss(b, t, v = .1, f = 7000, d = .05, type = 'highpass', q = .7) { const n = A.createBufferSource(), k = A.createBiquadFilter(), g = A.createGain(); n.buffer = noise; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(k); k.connect(g); g.connect(b); n.start(t, rnd(t * 91) * 1.5, d + .02); }
const snare = (b, t, v) => { hiss(b, t, v, 1900, .16, 'bandpass', .5); thump(b, t, v * .6, 240, 160, .09); };
const dum = (b, t, v) => { thump(b, t, v, 150, 74, .34); hiss(b, t, v * .10, 900, .03, 'bandpass'); }, tek = (b, t, v) => { hiss(b, t, v, 3600, .045, 'bandpass', 1.4); hit(b, 'mar', t, 86, v * .25, .05); };

/* ---- the pieces. step(n, t, s): n counts sixteenths, t is when, s how long one lasts ---- */
const at = (str, n) => { const c = str.replace(/\s/g, '').split(','); return c[n % c.length]; }, tune = (str, n) => { const v = at(str, n); return v === '' || v === '.' ? null : +v; };
const P = {
  /* a warm late afternoon on the platform */
  home: { bpm: 82, vol: 1.15, swing: .16, step(b, n, t, s) { const bar = Math.floor(n / 16), k = n % 16, C = [[50, 57, 61, 64, 66], [47, 57, 62, 66, 69], [43, 55, 59, 62, 66], [45, 55, 61, 64, 71]][bar % 4];
    if (k === 0 || k === 10) C.slice(1).forEach((m, i) => hit(b, 'epn', t + i * .012, m, k ? .07 : .11, s * (k ? 5 : 9))); if (k === 0 || k === 7 || k === 10) low(b, t, C[0] - (k === 7 ? -12 : 0), s * 3, k === 7 ? .15 : .24);
    if (k === 0 || k === 9) thump(b, t, .30); if (k === 4 || k === 12) { hiss(b, t, .05, 2400, .07, 'bandpass', 1.2); hit(b, 'mar', t, 80, .05, .04); } if (k % 2 === 0) hiss(b, t, k % 4 ? .022 : .012, 8000, .04);
    const m = tune('.,.,78,.,76,.,73,.,.,.,69,.,71,.,73,., .,.,.,.,.,.,74,.,73,.,71,.,.,.,69,., .,.,71,.,74,.,78,.,.,.,76,.,.,.,74,., 73,.,.,.,.,.,.,.,64,.,69,.,71,.,.,.', n); if (m && bar % 8 > 1) hit(b, 'gtr', t, m, .15, s * 6, .2); } },
  /* red dusk, tired amplifiers: a slow circling guitar over drums that never quite settle */
  radiohead: { bpm: 92, vol: 1.3, step(b, n, t, s) { const bar = Math.floor(n / 16), k = n % 16, c = bar % 8, C = [[41, 56, 60, 63, 67], [41, 56, 60, 63, 67], [37, 56, 60, 65, 68], [37, 56, 61, 63, 68], [46, 53, 60, 61, 65], [46, 53, 58, 61, 68], [39, 55, 58, 62, 65], [40, 55, 58, 61, 64]][c];
    const a = [1, 3, 4, 2, 3, 1, 4, 3, 2, 4, 3, 1, 3, 2, 4, 3][(k + c * 3) % 16]; if (k % 2 === 0 || rnd(n % 64) > .8) { hit(b, 'gtr', t, C[a] + 12, .115, 9, -.35); hit(b, 'gtr', t + s * 3, C[a] + 12, .034, 9, .5); }
    if (k === 0) { C.slice(1, 4).forEach(m => hold(b, t, m, s * 15, .013, 'sawtooth', 620, 1.1)); low(b, t, C[0], s * 5, .30, 'sawtooth', 260); } if (k === 7 || k === 10) low(b, t, C[0] + (k === 10 ? 7 : 0), s * 2.4, .24, 'sawtooth', 260);
    if (c > 1 || bar > 7) { if (k === 0 || k === 7 || k === 10 && c % 2) thump(b, t, .42, 120, 42); if (k === 4 || k === 12 || k === 15 && c % 4 === 3) snare(b, t, k === 15 ? .06 : .16); if (k % 2 === 0) hiss(b, t, .03 + .02 * rnd(n % 32), 8600, k === 14 ? .16 : .035); }
    const m = tune('.,.,.,.,.,.,.,.,.,.,.,.,72,.,.,., 75,.,.,.,.,.,74,.,.,.,.,.,72,.,.,., 68,.,.,.,.,.,.,.,.,.,.,.,.,.,.,., .,.,.,.,67,.,68,.,72,.,.,.,.,.,.,.', n); if (m && bar % 16 > 7) hold(b, t, m, s * 5, .030, 'triangle', 1700, .12, 14); } },
  /* a cafe by the river: oud and hand drum in maqam Rast */
  vi: { bpm: 104, vol: 1.35, step(b, n, t, s) { const R = [0, 2, 3.5, 5, 7, 9, 10.5, 12, 14, 15.5, 17, 19], bar = Math.floor(n / 16), k = n % 16; if (k === 0 || k === 8) dum(b, t, k ? .30 : .38); if (k === 2 || k === 6 || k === 12) tek(b, t, .13); if (k % 2 && rnd(n % 64) > .62) tek(b, t, .035); if (k % 4 === 2) hiss(b, t, .018, 9000, .05);
    if (k === 0 || k === 8) hit(b, 'oud', t, k ? 43 : 48, .20, s * 7);
    const m = tune(bar % 16 < 8 ? '4,.,.,4,5,.,4,.,3,.,2,.,3,.,4,., 2,.,.,.,.,.,1,2,3,.,2,.,1,.,.,., 4,.,.,5,6,.,5,.,4,.,3,.,4,.,5,., 4,.,.,.,.,.,.,.,.,.,4,3,2,.,1,., 0,.,.,1,2,.,3,.,4,.,3,.,2,.,1,., 2,.,.,.,3,.,2,.,1,.,.,.,.,.,.,., 0,.,2,.,4,.,3,.,2,.,1,.,2,.,1,., 0,.,.,.,.,.,.,.,.,.,.,.,.,.,.,.' : '7,.,.,7,8,.,7,.,6,.,5,.,6,.,7,., 5,.,.,.,4,.,.,.,.,.,.,.,4,5,6,., 7,.,8,.,9,.,8,.,7,.,6,.,5,.,4,., 5,.,.,.,.,.,.,.,4,.,3,.,2,.,3,., 4,.,.,4,3,.,2,.,3,.,.,3,2,.,1,., 2,.,3,.,4,.,2,.,1,.,.,.,.,.,.,., 0,.,1,.,2,.,3,.,2,.,1,.,.,.,1,., 0,.,.,.,.,.,.,.,.,.,.,.,.,.,.,.', n);
    if (m != null) { hit(b, 'oud', t, 60 + R[m], .30, s * 5, -.15); if (rnd(n % 128) > .7) hit(b, 'oud', t + s * .5, 60 + R[m], .13, s * 2, -.15); } if (bar % 8 > 3 && k % 4 === 0) for (let i = 0; i < 4; i++) hit(b, 'sant', t + i * s, 72 + R[[4, 2, 0, 2][k / 4]], .028, s * 2, .45); } },
  /* two clocks, one board */
  checkmate: { bpm: 112, vol: 1.5, step(b, n, t, s) { const bar = Math.floor(n / 16), k = n % 16, C = [[38, 62, 65, 69], [38, 62, 65, 70], [43, 62, 67, 70], [45, 61, 64, 67]][Math.floor(bar / 2) % 4];
    if (k % 4 === 0) { hiss(b, t, .06, k % 8 ? 3100 : 4200, .018, 'bandpass', 5); hit(b, 'mar', t, k % 8 ? 88 : 93, .05, .03, k % 8 ? .5 : -.5); }
    const p = '1,.,3,.,2,.,1,3,.,2,.,3,1,.,2,.'; const m = tune(p, n); if (m) hit(b, 'pizz', t, C[m], .30, s * 2, k % 4 ? .25 : -.25); if (k === 0 || k === 6 || k === 8 && bar % 2) hit(b, 'pizz', t, C[0], .5, s * 3); if (k === 0 && bar % 2 === 0) thump(b, t, .34, 92, 60, .6);
    if (bar % 8 > 3 && k === 0) hold(b, t, [74, 73, 70, 69][bar % 4], s * 14, .022, 'sawtooth', 1300, .35, 10); if (bar % 8 === 7 && k > 7) hit(b, 'pizz', t, 57 + (k - 8) * 1, .10 + k * .008, s); } },
  /* a quiet reading room */
  legal: { bpm: 66, vol: 2.1, step(b, n, t, s) { const bar = Math.floor(n / 16), k = n % 16, C = [[43, 58, 62, 67, 70], [41, 57, 60, 65, 69], [39, 55, 58, 63, 67], [38, 57, 62, 66, 69], [36, 55, 60, 63, 67], [43, 58, 62, 67, 70], [45, 57, 60, 63, 69], [38, 54, 60, 62, 69]][bar % 8];
    if (k % 2 === 0) hit(b, 'harp', t, C[[1, 2, 3, 4, 3, 2, 3, 2][k / 2]], k ? .13 : .18, 9, (k / 16 - .5) * .5); if (k === 0) { hold(b, t, C[0], s * 15, .055, 'sawtooth', 420, .35, 7); hold(b, t, C[2], s * 15, .011, 'sawtooth', 700, .9); }
    const m = tune('.,.,.,.,.,.,.,.,74,.,.,.,72,.,70,., 69,.,.,.,.,.,.,.,.,.,72,.,70,.,69,., 67,.,.,.,.,.,.,.,70,.,.,.,69,.,67,., 66,.,.,.,.,.,.,.,.,.,.,.,.,.,.,., 63,.,.,.,.,.,67,.,.,.,65,.,63,.,.,., 62,.,.,.,.,.,.,.,.,.,70,.,69,.,67,., 69,.,.,.,.,.,63,.,.,.,.,.,60,.,.,., 62,.,.,.,.,.,.,.,.,.,.,.,.,.,.,.', n); if (m && bar % 16 > 3) hold(b, t, m, s * 3.4, .034, 'sawtooth', 1250, .14, 12); if (bar % 4 === 3 && k === 12) hiss(b, t, .02, 2600, .4, 'bandpass', .8); } },
  /* shop window, sunny side */
  nova: { bpm: 112, vol: 1, step(b, n, t, s) { const bar = Math.floor(n / 16), k = n % 16, C = [[41, 57, 60, 64, 67], [40, 55, 59, 62, 66], [38, 53, 57, 60, 64], [43, 53, 57, 59, 64]][bar % 4];
    if (k % 8 === 0) thump(b, t, .34); if (k % 8 === 4) { hiss(b, t, .085, 1500, .10, 'bandpass', .8); hiss(b, t + .012, .05, 1700, .07, 'bandpass', .8); } if (k % 4 === 2) hiss(b, t, .05, 7600, .06); if (k % 2) hiss(b, t, .013, 9500, .025);
    if (k === 0 || k === 3 || k === 6 || k === 11 || k === 14) C.slice(1).forEach(m => hit(b, 'epn', t, m, .062, s * 1.6)); if (k === 0 || k === 6 || k === 8 || k === 14) low(b, t, C[0] + (k === 14 ? 12 : 0), s * 1.8, .24);
    const m = tune('76,.,.,79,.,.,76,.,74,.,72,.,.,.,.,., 74,.,.,78,.,.,74,.,71,.,.,.,.,.,67,., 72,.,.,76,.,.,72,.,69,.,72,.,74,.,.,., 71,.,.,.,74,.,.,.,.,.,.,.,72,.,74,.', n); if (m && bar % 8 > 1) hit(b, 'mar', t, m, .20, 9, .2); if (bar % 4 === 3 && k === 8) [84, 88, 91].forEach((q, i) => hit(b, 'bell', t + i * .05, q, .035, 9, .4)); } },
  /* a small waltz for an old picture house */
  kino: { bpm: 138, vol: 1, beat: 12, step(b, n, t, s) { const bar = Math.floor(n / 12), k = n % 12, C = [[36, 60, 64, 67], [33, 60, 64, 69], [38, 60, 65, 69], [31, 59, 65, 67], [40, 59, 62, 67], [33, 61, 64, 67], [38, 60, 65, 69], [31, 59, 62, 65]][bar % 8];
    if (k === 0) hit(b, 'piano', t, C[0] + 12 * (bar % 2 ? 0 : 0), .32, s * 5); if (k === 4 || k === 8) C.slice(1).forEach(m => hit(b, 'piano', t, m, .075, s * 2)); if (rnd(n) > .72) hiss(b, t + rnd(n + .5) * s, .012 + .02 * rnd(n * 3), 5200, .006, 'bandpass', 2);
    const m = tune('76,.,.,.,.,.,.,.,79,.,77,., 76,.,.,.,72,.,.,.,69,.,.,., 74,.,.,.,.,.,.,.,77,.,76,., 74,.,.,.,71,.,.,.,67,.,.,., 71,.,.,.,.,.,.,.,74,.,72,., 73,.,.,.,76,.,.,.,79,.,.,., 77,.,.,.,74,.,.,.,69,.,.,., 71,.,.,.,.,.,.,.,67,.,.,.', n); if (m) { if (bar % 16 < 8) hold(b, t, m, s * 3.2, .040, 'square', 1150, .035, 9); else { hit(b, 'piano', t, m, .20); hit(b, 'piano', t, m + 12, .08); } } } },
  /* five machines agreeing with each other */
  pulse: { bpm: 122, vol: 1.2, step(b, n, t, s) { const bar = Math.floor(n / 16), k = n % 16, C = [[45, 0, 3, 7, 10, 14], [41, 0, 4, 7, 11, 14], [48, 0, 4, 7, 9, 14], [43, 0, 4, 7, 9, 14]][Math.floor(bar / 2) % 4], g = k % 4 === 0 ? .3 : k % 4 === 1 ? .7 : 1;
    if (k % 4 === 0) thump(b, t, .46, 140, 44, .22); if (k % 4 === 2) hiss(b, t, .045, 8200, .05); if (k === 4 || k === 12) hiss(b, t, .06, 1800, .12, 'bandpass', .6);
    if (k % 4) low(b, t, C[0] - 12, s * .8, .24 * g, 'sawtooth', 380); const q = C[1 + (n * 3 + Math.floor(n / 5)) % 5]; hit(b, 'sant', t, C[0] + 12 + q, .10 * g, s * 1.5, Math.sin(n * .39) * .6); if (n % 5 === 0) hit(b, 'bell', t, C[0] + 24 + q, .035, s * 4, -Math.sin(n * .39) * .7);
    if (k === 0 && bar % 2 === 0) [C[2], C[3], C[5]].forEach(m => hold(b, t, C[0] + 12 + m, s * 30, .012, 'sawtooth', 1100, .8)); } },
  /* patterns that drift apart and find each other again */
  texture: { bpm: 96, vol: 1.9, step(b, n, t, s) { const S = [61, 63, 66, 68, 70, 73, 75, 78], U = [0, 4, 2, 5, 3], W = [5, 2, 6, 3, 7, 4, 1], root = [42, 47, 39, 44][Math.floor(n / 56) % 4]; hit(b, 'mar', t, S[U[n % 5]], n % 5 ? .10 : .17, 9, -.5); if (n % 2 === 0) hit(b, 'mar', t, S[W[(n / 2) % 7]] + 12, .085, 9, .5);
    if (n % 56 === 0) { hold(b, t, root, s * 54, .05, 'triangle', 420, 1.2); [12, 19, 24, 28].forEach(m => hold(b, t, root + m, s * 54, .010, 'sawtooth', 760, 1.6)); } if (n % 35 === 0) hit(b, 'bell', t, S[(n / 35 * 3) % 8] + 12, .075, 9, .1); if (n % 8 === 4) hiss(b, t, .012, 6000, .12, 'bandpass', .6); } },
  /* a road crew with good timing */
  signal: { bpm: 98, vol: 0.8, swing: .12, step(b, n, t, s) { const bar = Math.floor(n / 16), k = n % 16, r = [40, 40, 45, 43][Math.floor(bar / 2) % 4]; if (k === 0 || k === 6 || k === 10) thump(b, t, .42, 110, 48); if (k === 4 || k === 12) { hit(b, 'clank', t, 62, .12, 9, .2); hiss(b, t, .07, 1800, .1, 'bandpass'); } if (k === 7 || k === 14 || k === 15 && bar % 2) hit(b, 'clank', t, k === 7 ? 74 : 69, .07, 9, -.5); if (k % 2 === 0) hiss(b, t, .03, 6500, .03);
    const m = tune('0,.,.,0,.,.,7,.,.,0,10,.,.,12,.,10, 0,.,.,0,.,.,3,.,5,.,.,.,3,.,-2,.', n); if (m != null) low(b, t, r + m, s * 1.5, .36, 'sawtooth', 420); if (k === 2 || k === 8 && bar % 2) [r + 24, r + 27, r + 31, r + 34].forEach(q => hit(b, 'gtr', t, q, .075, s * .9, -.3)); if (bar % 8 > 3) { const q = tune('.,.,.,.,.,.,.,.,76,.,79,.,.,.,.,., 74,.,.,76,.,.,71,.,.,.,.,.,.,.,.,.', n); if (q) hold(b, t, q, s * 2, .035, 'square', 1500, .02, 8); } } }
};

/* ---- playing them ---- */
function track(id, when = 0, fade = 1.6) { const p = P[id]; if (!p) return null; const g = A.createGain(), t = A.currentTime + when; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p.vol, t + fade); g.connect(master); g.connect(wet); return { id, p, g, n: 0, t: t + .06 }; }
function run(until) { for (const k of live) { const s = 60 / k.p.bpm / 4; while (k.t < until) { k.p.step(k.g, k.n, k.t + (k.n % 2 ? s * (k.p.swing || 0) : 0), s); k.n++; k.t += s; } } }
function fadeOut(d = 1.4) { const t = A.currentTime; for (const k of live) { const g = k.g; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, d / 3); setTimeout(() => g.disconnect(), d * 1000 + 2500); } live = []; }
function change(id, wait = 0) { if (live.length && live[0].id === id) return; fadeOut(wait ? 1.6 : 1.1); const k = track(id, wait, 2); if (k) live = [k]; }
function pump() { if (on && !document.hidden && A.state === 'running') { for (const k of live) if (k.t < A.currentTime) k.t = A.currentTime + .05; run(A.currentTime + .22); } }
function make(ctx) {
  A = ctx || new (window.AudioContext || window.webkitAudioContext)(); B = {}; out = A.createGain(); out.gain.value = ctx ? .8 : 0; const c = A.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; const lo = A.createBiquadFilter(), hi = A.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 170; lo.gain.value = -5; hi.type = 'highshelf'; hi.frequency.value = 900; hi.gain.value = 5; out.connect(lo); lo.connect(hi); hi.connect(c); const lim = A.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 1; cv[i] = Math.tanh(x * 1.35) / 1.02; } lim.curve = cv; c.connect(lim); lim.connect(A.destination); master = A.createGain(); master.gain.value = .85; master.connect(out); train = A.createGain(); train.connect(out);
  noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd(i) * 2 - 1; }
  hall = A.createConvolver(); const L = Math.floor(A.sampleRate * 1.9), h = A.createBuffer(2, L, A.sampleRate); for (let k = 0; k < 2; k++) { const d = h.getChannelData(k); let l = 0; for (let i = 0; i < L; i++) { l += (rnd(i * 1.37 + k * 777) * 2 - 1 - l) * .45; d[i] = l * Math.pow(1 - i / L, 3.2); } } hall.buffer = h; wet = A.createGain(); wet.gain.value = .26; wet.connect(hall); hall.connect(out);
  const amb = A.createGain(), f = A.createBiquadFilter(), n = A.createBufferSource(); amb.gain.value = .012; f.type = 'lowpass'; f.frequency.value = 300; n.buffer = noise; n.loop = true; n.connect(f); f.connect(amb); amb.connect(train); n.start();
}
function air(t, d, v, f0, f1, type = 'bandpass') { const n = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); n.buffer = noise; n.loop = true; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .35); g.gain.linearRampToValueAtTime(0, t + d); n.connect(f); f.connect(g); g.connect(train); n.start(t); n.stop(t + d); }
/* tap sounds go past the music straight to the mix, with a little of the same room */
let bus0, busA; const last = {};
function bus() { if (busA !== A) { busA = A; bus0 = A.createGain(); bus0.gain.value = .9; bus0.connect(out); const s = A.createGain(); s.gain.value = .18; bus0.connect(s); s.connect(hall); } return bus0; }
function chirp(b, t, f0, f1, d, v) { const o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d * 1.7); o.connect(g); g.connect(b); o.start(t); o.stop(t + d * 1.8); }
function sweep(b, t, d, v, f0, f1, f2) { const n = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); n.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.3; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d * .5); f.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .45); g.gain.linearRampToValueAtTime(0, t + d); n.connect(f); f.connect(g); g.connect(b); n.start(t); n.stop(t + d + .02); }
export const audio = {
  wake() { if (on && A.state !== 'running') A.resume(); },
  toggle() { if (!A) make(); on = !on; A.resume(); out.gain.setTargetAtTime(on ? .8 : 0, A.currentTime, .12); if (on) { live = []; change(cur || 'home'); clearInterval(timer); timer = setInterval(pump, 60); pump(); } else { clearInterval(timer); fadeOut(.4); } return on; },
  /* doors, motor, rails; the next stop's music comes up under them */
  depart(next) {
    if (!on) return; const t = A.currentTime + .02; hit(train, 'bell', t, 76, .10); hit(train, 'bell', t + .24, 72, .10); air(t + .35, .7, .10, 1400, 500);
    for (const [k, v] of [[1, .040], [2.01, .022], [3.02, .012]]) { const o = A.createOscillator(), f = A.createBiquadFilter(), g = A.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 700; o.frequency.setValueAtTime(46 * k, t + 1); o.frequency.exponentialRampToValueAtTime(205 * k, t + 2.3); o.frequency.exponentialRampToValueAtTime(48 * k, t + 3.8); g.gain.setValueAtTime(0, t + .9); g.gain.linearRampToValueAtTime(v, t + 1.7); g.gain.linearRampToValueAtTime(0, t + 3.9); o.connect(f); f.connect(g); g.connect(train); o.start(t + .9); o.stop(t + 4); }
    air(t + 1, 2.8, .16, 260, 800, 'lowpass'); for (let i = 0; i < 4; i++) { const q = t + 1.45 + i * .46; thump(train, q, .13, 90, 52, .10); thump(train, q + .11, .10, 84, 50, .10); } change(next || 'home', 1.7);
  },
  arrive() { if (!on) return; const t = A.currentTime + .02; air(t, .6, .09, 1900, 600); hit(train, 'bell', t + .05, 72, .08); hit(train, 'bell', t + .27, 79, .08); },
  /* small answers to a tap; silent while sound is off */
  fx(name, test) {
    if (!test && (!on || !A || A.state !== 'running')) return; const b = bus(), t = A.currentTime + .012, r = .94 + Math.random() * .12; if (!test) { if (t - (last[name] || -1) < .05) return; last[name] = t; }
    ({
      pop() { chirp(b, t, 240 * r, 880 * r, .085, .95); hiss(b, t, .14, 3200, .025, 'bandpass', 1); },
      chime() { [84, 88, 91].forEach((m, i) => hit(b, 'epn', t + i * .075, m, .20 - i * .03)); hit(b, 'bell', t + .15, 96, .035); },
      boing() { const o = A.createOscillator(), l = A.createOscillator(), k = A.createGain(), g = A.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(150 * r, t); o.frequency.exponentialRampToValueAtTime(330 * r, t + .55); l.frequency.setValueAtTime(17, t); l.frequency.linearRampToValueAtTime(8, t + .6); k.gain.setValueAtTime(95, t); k.gain.linearRampToValueAtTime(4, t + .6); l.connect(k); k.connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.75, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(g); g.connect(b); o.start(t); l.start(t); o.stop(t + .75); l.stop(t + .75); },
      whoosh() { sweep(b, t, .55, .42, 320, 2600, 700); },
      tick() { hiss(b, t, .5, 3900, .02, 'bandpass', 4); hit(b, 'mar', t, 91, .55, .05); },
      purr() { const n = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), l = A.createOscillator(), k = A.createGain(), v = A.createGain(); n.buffer = noise; n.loop = true; f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 3; l.type = 'sawtooth'; l.frequency.setValueAtTime(23, t); l.frequency.linearRampToValueAtTime(27, t + .55); l.frequency.linearRampToValueAtTime(21, t + 1.15); k.gain.value = .5; v.gain.value = .5; l.connect(k); k.connect(v.gain); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.1, t + .18); g.gain.setValueAtTime(1.1, t + .75); g.gain.linearRampToValueAtTime(0, t + 1.2); n.connect(f); f.connect(v); v.connect(g); g.connect(b); n.start(t); l.start(t); n.stop(t + 1.25); l.stop(t + 1.25); low(b, t, 38, 1, .16, 'triangle', 200); },
      horn() { for (const [q, d] of [[0, .13], [.19, .30]]) for (const m of [65, 69]) hold(b, t + q, m, d, .085, 'square', 1500, .012); },
      sparkle() { [88, 95, 92, 100, 97, 103].forEach((m, i) => hit(b, 'bell', t + i * .052, m, .19 - i * .014, 9, (i % 2 ? .5 : -.5))); hiss(b, t, .04, 9000, .3); }
    })[name]?.();
  },
  place(id) { cur = id; if (on) change(id || 'home'); },
  ids: Object.keys(P),
  /* a piece on its own, faster than real time, for checking */
  async sheet(id, sec) { const keep = [A, out, master, train, wet, hall, noise, B, live]; const c = new OfflineAudioContext(2, 44100 * sec, 44100); make(c); live = []; if (id.startsWith('fx:')) this.fx(id.slice(3), true); else { live = [track(id, 0, .05)]; run(sec); } const r = await c.startRendering();[A, out, master, train, wet, hall, noise, B, live] = keep; return r; }
};
document.addEventListener('visibilitychange', () => { if (A && on) document.hidden ? A.suspend() : A.resume(); });
