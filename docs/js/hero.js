// The traveller: on every ride he is busy with something else.
import { THREE, sign, lerp, ss, clamp } from './core.js';
import { kit, G, phone, put, guitar } from './props.js';
import { reach, hand, stand, alive, rot, hold, mx3 } from './rig.js';
const V = new THREE.Vector3();
function cube() {
  const g = new THREE.Group(), K = ['#f4f4f0', '#e23b2e', '#1f9e57', '#f5c62c', '#2766d8', '#f07f1f'], S = .0238; let r = 7; const c = () => K[(r = (r * 31 + 11) % 97) % 6]; g.L = [];
  for (let l = -1; l < 2; l++) { const a = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { a.push([G.slab(S * .97, S * .97, S * .97, .003), '#101114', i * S, 0, j * S]); const o = S * 1.5, w = S * .80;
      if (j === 1) { a.push([G.slab(w, w, .002, .004), c(), i * S, 0, o]); a.push([G.slab(w, w, .002, .004), c(), i * S, 0, -o]); a.push([G.slab(.002, w, w, .0009), c(), o, 0, i * S]); a.push([G.slab(.002, w, w, .0009), c(), -o, 0, i * S]); }
      if (l) a.push([G.slab(w, w, .002, .004), c(), i * S, l * S * .5, j * S, Math.PI / 2]); }
    const m = kit(a); m.position.y = l * S; g.add(m); g.L.push(m); } return g;
}
const pad = () => kit([[G.slab(.120, .062, .026, .022), '#f3f5f8'], [G.slab(.050, .030, .004, .006), '#dfe4ea', 0, .010, .0145], ...[-1, 1].flatMap(s => [[G.cyl(.0185, .0135, .072, 14), '#f3f5f8', s * .058, -.030, -.004, 0, 0, s * .30], [G.sph(.0137, 12, 8), '#f3f5f8', s * .0686, -.0645, -.004], [G.sph(.020, 14, 10), '#f3f5f8', s * .050, .010, -.002, 0, 0, 0, 1, 1, .72], [G.cyl(.0125, .0125, .004, 16), '#1a1c22', s * .026, -.014, .014, Math.PI / 2], [G.cyl(.0088, .0066, .012, 14), '#24272f', s * .026, -.014, .021, Math.PI / 2], [G.box(.026, .010, .012), '#d5dae1', s * .046, .032, -.006]]), [G.box(.018, .006, .004), '#24272f', -.046, .012, .0145], [G.box(.006, .018, .004), '#24272f', -.046, .012, .0145], ...[['#3fb58a', 0, .008], ['#e25a4c', .008, 0], ['#4c86e2', 0, -.008], ['#d977b8', -.008, 0]].map(([c, x, y]) => [G.cyl(.0036, .0036, .004, 10), c, .046 + x, .012 + y, .0148, Math.PI / 2]), [G.box(.030, .0022, .002), '#4fb4ff', 0, .027, .0142]]);
const ball = () => kit([[G.sph(.112, 28, 20), '#dd7a2c'], [G.tor(.1115, .0022, 5, 40), '#2a1a12'], [G.tor(.1115, .0022, 5, 40), '#2a1a12', 0, 0, 0, 0, Math.PI / 2], ...[-1, 1].map(s => [G.tor(.094, .0022, 5, 36), '#2a1a12', 0, 0, s * .0605])]);
export const ACTS = ['guitar', 'pad', 'cube', 'ball', 'juggle', 'selfie'];
export function hero(c) {
  const P = { guitar: guitar('#2f7f78'), pad: pad(), cube: cube(), ball: ball(), juggle: new THREE.Group(), selfie: phone((x, w, h) => { x.fillStyle = '#8fc7f0'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8b13a'; x.fillRect(0, h * .72, w, h * .28); x.fillStyle = '#1d1e24'; x.beginPath(); x.roundRect(w * .18, h * .62, w * .64, h * .4, .015); x.fill(); x.fillStyle = '#d6a27c'; x.beginPath(); x.ellipse(w / 2, h * .48, .020, .026, 0, 0, 7); x.fill(); x.fillStyle = '#15110f'; x.beginPath(); x.ellipse(w / 2, h * .375, .025, .016, 0, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = .0014; for (const s of [-1, 1]) { x.beginPath(); x.roundRect(w / 2 + s * .009 - .007, h * .46, .014, .010, .002); x.stroke(); } x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, h * .92, .007, 0, 7); x.fill(); }, '#e9edf2') };
  const J = ['#e4553a', '#f0b429', '#2f7fd0'].map(k => { const m = kit([[G.sph(.034, 18, 12), k], [G.tor(.0338, .0016, 5, 26), '#fff3dc']]); P.juggle.add(m); return m; });
  for (const k in P) if (k !== 'guitar') c.g.add(P[k]); c.b.chest.add(P.guitar); put(P.guitar, -.085, -.17, .155, 0, -.16, .38);
  /* o: { L lean, sw sway, out 0..1 doors opening, bump } */
  return (t, name, o) => {
    for (const k in P) P[k].visible = k === name; const { L, sw, out, bump } = o; alive(c, t); c.gaze = 0; c.lx = 0; c.ly = .22 * (1 - out); c.b.mouth.scale.y = 1 + .6 * out; c.b.mouth.scale.x = 1; c.b.brow.position.y = c.rest.brow.y;
    const beat = name === 'guitar' ? .02 * Math.pow(Math.abs(Math.cos(t * 4.4)), 6) : 0;
    rot(c.b.hips, 0, 0, L * .5 - sw); stand(c, .11, .05, -.04, .012 - bump + beat); rot(c.b.spine, .02, 0, L * .8 - sw); rot(c.b.neck, .06 * (1 - out), 0, -L * .5); const H = (x, y, z = 0) => rot(c.b.head, lerp(x, -.02, out), lerp(y, .40, out), z - L * .5);
    if (name === 'cube') {
      const q = t * 1.5, n = Math.floor(q), e = ss(.15, .75, q - n), w = n & 1; H(.22, -.04, .04 * Math.sin(t * .7)); const y = 1.15; P.cube.position.set(0, y, .31); P.cube.rotation.set(.45, .55 + .12 * Math.sin(t * .8), .10 * Math.sin(t * .6));
      const T = k => (Math.floor((n + (k ? 0 : 1)) / 2) + ((n & 1) === (k ? 1 : 0) ? e : 0)) * Math.PI / 2; P.cube.L[2].rotation.y = T(1); P.cube.L[0].rotation.y = -T(0); const u = Math.sin(e * Math.PI) * .5;
      hold(c, 'L', [.040, y - .012, .305], [-.10 - (w ? 0 : u), .42, .86], [-1, .15 - .3 * u, 0], [1, -.9, -.1], .006); hold(c, 'R', [-.040, y + .010 * (w ? 1 : 0), .305], [.10 + (w ? u : 0), .46, .86], [1, .15 - .3 * u, 0], [-1, -.9, -.1], .006); c.b.brow.position.y -= .004;
    } else if (name === 'pad') {
      const s = Math.sin(t * 1.3) * .5 + Math.sin(t * 2.9) * .5, y = 1.10 + .008 * Math.sin(t * 5); H(.16, .05 * s, .10 * s); rot(c.b.chest, .04, .04 * s, .05 * s); P.pad.position.set(.01 * s, y, .32); P.pad.rotation.set(-.80, Math.PI, .16 * s, 'YXZ');
      for (const [k, m] of [['L', 1], ['R', -1]]) hold(c, k, [m * .070 + .01 * s, y - .036 + m * .010 * s, .292], [-m * .30, .34 + .05 * Math.sin(t * 11 + m), .88], [-m * .82, .50, .10], [m, -.9, -.1], .010); c.b.mouth.scale.y = 1 + .8 * Math.max(0, s);
    } else if (name === 'ball') {
      const q = (t * .75) % 1, f = q < .62 ? q / .62 : 1, up = 4 * f * (1 - f), d = q < .62 ? 0 : Math.sin((q - .62) / .38 * Math.PI), y = 1.12 - .07 * d; c.ly = .22 - .35 * up; H(.02 - .16 * up, -.18, 0); P.ball.position.set(-.18, y + .124 + .30 * up, .34); P.ball.rotation.set(-t * 4.7, .4, .3);
      hold(c, 'R', [-.18, y, .34], [.12, .02, 1], [0, 1, -.02], [-1, -.8, -.2], .002); hold(c, 'L', mx3([.23, .96, .24], [.10, y + .06, .36], .25), [-.35, .20, .9], [-.7, .7, 0], [1, -.8, -.2]);
    } else if (name === 'juggle') {
      const b = t * 2.5, X = .105, O = .215, Y = 1.10, F = 1.9, z = .33; H(-.08, 0, .03 * Math.sin(t)); c.ly = -.10;
      J.forEach((m, i) => { const a = b - i + 30, k = Math.floor(a / 3), f = a - 3 * k, s = (i + 3 * k) & 1 ? -1 : 1; if (f < F) { const u = f / F; m.position.set(lerp(s * X, -s * O, u), Y + .048 + 4 * .36 * u * (1 - u), z); } else { const u = (f - F) / (3 - F); m.position.set(-s * lerp(O, X, u), Y + .048 - .045 * Math.sin(u * Math.PI), z); } m.rotation.set(t * 5 + i, i, 0); });
      for (const [k, s, p] of [['L', 1, 0], ['R', -1, 1]]) { const g = (((b + 30 - p) % 2) + 2) % 2, u = g < .9 ? 1 - g / .9 : (g - .9) / 1.1, y = g < .9 ? Y : Y - .045 * Math.sin(u * Math.PI); hold(c, k, [s * lerp(O, X, g < .9 ? u : u), y, z], [-s * .10, .06, 1], [0, 1, -.06], [s, -.9, -.2], .002); } c.b.mouth.scale.y = 1.3;
    } else if (name === 'guitar') {
      const A = P.guitar, b = t * 1.4; rot(c.b.chest, .12, 0, 0); H(.20 + beat * 5, .22, .06 * Math.sin(b * Math.PI)); A.updateWorldMatrix(true, false); const at = (x, y, z) => { c.g.worldToLocal(A.localToWorld(V.set(x, y, z))); return [V.x, V.y, V.z]; }, O = at(0, 0, 0), dir = (x, y, z) => at(x, y, z).map((n, j) => n - O[j]);
      hold(c, 'L', at(.38 + .055 * Math.sin(Math.floor(b) * 2.4), -.026, .016), dir(.05, .80, .60), dir(0, .60, -.80), [.9, -1, -.1], .004, 1.35); hold(c, 'R', at(.01, -.02 + .035 * Math.sin(b * Math.PI * 2), .075), dir(.66, -.72, -.10), dir(-.05, .05, -1), [-1, .1, -.4], .004, 1.35);
    } else {
      const p = Math.sin(t * .8), x = -.24 + .03 * p, y = 1.47; H(-.06, -.42 + .06 * p, .14 * p); c.lx = -.10; c.ly = 0; c.b.mouth.scale.y = 1.8; c.b.mouth.scale.x = 1.12; P.selfie.position.set(x, y, .46); P.selfie.rotation.set(.10, Math.PI + .46, .06 * p, 'YXZ'); hold(c, 'R', [x - .010, y - .050, .475], [.38, .92, .10], [.38, .06, -.92], [-1, -.8, -.1], .012); const wv = Math.sin(t * 7) * .06; hold(c, 'L', [.37 + wv, 1.30, .20], [wv * 3, 1, .06], [-.35, 0, .94], [1, -.9, -.1]);
    }
  };
}
