// A small acting kit: poses, cues, follow-through, and reactions to a tap. Shared by Nova, KINO, PULSE, Texture, Signal and the train.
import { THREE, clamp, ss } from './core.js';
import { audio } from './sound.js';
import { hold, sit, stand, alive } from './rig.js';
/* A pose is 48 numbers. 0 left hand (place, fingers, palm, elbow), 13 right hand, 26 head, 29 spine, 32 hips (shift, drop, turn, roll),
   36 feet, 39 mouth open, 40 mouth wide, 41 brow, 42 lids, 43 eyes, 45 how much he looks at the visitor, 46 shoulders, 47 hips forward */
const N = 48, REST = new Float32Array([.235, .670, .08, .05, -1, .15, -1, 0, -.1, 1, -.4, -.3, 0, -.235, .670, .08, -.05, -1, .15, 1, 0, -.1, -1, -.4, -.3, 0, -.02, 0, 0, .01, 0, 0, 0, .014, 0, 0, .05, -.03, .10, 1.22, 1.12, .004, 1, 0, 0, 0, 0, 0]);
/* eyes lead, then the head, the body, the hands, and the face settles last */
const LAG = new Float32Array(N), SOFT = new Uint8Array(N);
for (let i = 0; i < N; i++) { LAG[i] = i < 26 ? .10 : i < 29 ? -.06 : i < 32 ? 0 : i < 39 ? -.03 : i < 43 ? .06 : i < 46 ? -.18 : 0; SOFT[i] = i >= 36 ? 1 : 0; }
const AT = { L: 0, R: 13 }, SLOT = { h: 26, s: 29, p: 32, f: 36, k: 43 }, ONE = { m: 39, w: 40, b: 41, e: 42, v: 45, u: 46, z: 47 };
export function pose(o, base = REST) {
  const a = new Float32Array(base);
  for (const k in o) { const q = o[k]; if (k in AT) { const i = AT[k]; a.set(q[0], i); if (q[1]) a.set(q[1], i + 3); if (q[2]) a.set(q[2], i + 6); if (q[3]) a.set(q[3], i + 9); a[i + 12] = q[4] || 0; } else if (k in SLOT) a.set(q, SLOT[k]); else a[ONE[k]] = q; }
  return a;
}
/* wind up a little, go a little past, settle */
export const back = (u, c = .95) => { u = clamp(u); return u < .5 ? (4 * u * u * ((c + 1) * 2 * u - c)) / 2 : ((2 * u - 2) * (2 * u - 2) * ((c + 1) * (2 * u - 2) + c) + 2) / 2; };
const soft = u => { u = clamp(u); return u * u * (3 - 2 * u); };
/* cues: [[second, pose, duration], ...] in order, looping every D */
export function play(out, cues, q, D) {
  const n = cues.length; let g = -9, k = 0, kb = 0, A = null, B = null, arc = 0;
  for (let i = 0; i < N; i++) {
    if (LAG[i] !== g) { g = LAG[i]; let x = q - g; if (x < 0) x += D; else if (x >= D) x -= D; let j = n - 1; while (j >= 0 && cues[j][0] > x) j--; let el; if (j < 0) { j = n - 1; el = x + D - cues[j][0]; } else el = x - cues[j][0]; B = cues[j][1]; A = cues[(j + n - 1) % n][1]; const u = el / cues[j][2]; k = soft(u); kb = back(u); arc = u < 1 ? Math.sin(Math.PI * clamp(u)) : 0; }
    out[i] = A[i] + (B[i] - A[i]) * (SOFT[i] ? k : kb);
    if (arc && (i === 2 || i === 15)) { const d = Math.hypot(A[i] - B[i], A[i - 1] - B[i - 1], A[i - 2] - B[i - 2]); out[i] += arc * Math.min(.09, d * .22); }
  }
  return out;
}
/* lay a pose over what he is doing: in for a seconds, held for b, out over c */
export function over(out, p, age, a = .5, b = 1.4, c = .6) {
  if (age < -.3 || age > a + b + c + .4) return 0; let g = -9, w = 0, wb = 0;
  for (let i = 0; i < N; i++) { if (LAG[i] !== g) { g = LAG[i]; const x = age - g - .18, o = 1 - soft((x - a - b) / c); w = soft(x / a) * o; wb = back(x / a) * o; } out[i] += (p[i] - out[i]) * (SOFT[i] ? w : wb); }
  return soft(age / a) * (1 - soft((age - a - b) / c));
}
export const add = (out, k, v) => { out[k in ONE ? ONE[k] : SLOT[k]] += v; };
/* turn the head and the eyes towards a place in the world; w = how much */
const V = new THREE.Vector3();
export function aim(c, out, p, w, share = .72) {
  if (w <= .001) return; c.g.updateWorldMatrix(true, false); V.copy(p); c.g.worldToLocal(V); const y0 = c.seat ? c.seat + .62 : 1.46, body = out[34] + out[30] * 1.5, yaw = Math.atan2(V.x, V.z) - body, pit = Math.atan2(y0 - V.y, Math.hypot(V.x, V.z)) - out[29];
  const hy = clamp(yaw * share, -1.05, 1.05), hx = clamp(pit * share, -.45, .5);
  out[26] += (hx - out[26]) * w; out[27] += (hy - out[27]) * w; out[43] += (clamp(yaw - hy, -.5, .5) - out[43]) * w; out[44] += (clamp(pit - hx, -.3, .3) - out[44]) * w;
}
const H = (c, s, o, i) => { P3[0] = o[i]; P3[1] = o[i + 1]; P3[2] = o[i + 2]; F3[0] = o[i + 3]; F3[1] = o[i + 4]; F3[2] = o[i + 5]; N3[0] = o[i + 6]; N3[1] = o[i + 7]; N3[2] = o[i + 8]; E3[0] = o[i + 9]; E3[1] = o[i + 10]; E3[2] = o[i + 11]; hold(c, s, P3, F3, N3, E3, o[i + 12]); }, P3 = [0, 0, 0], F3 = [0, 0, 0], N3 = [0, 0, 0], E3 = [0, 0, 0];
/* put the numbers on the bones. o: { cam, seat: {h, spread, fwd}, tilt, bump, pre(out) } */
export function body(c, out, t, o = {}) {
  const b = c.b, r = c.rest; c.seat = o.seat ? o.seat.h : 0; if (o.cam) aim(c, out, o.cam.position, out[45]);
  const tilt = o.tilt || 0, bump = o.bump || 0; b.hips.rotation.set(0, out[34], out[35] + tilt * .6);
  if (o.legs) o.legs(c); else if (o.seat) sit(c, o.seat.h + bump, o.seat.spread ?? .11, o.seat.fwd ?? .36); else { b.hips.position.x = out[32]; b.hips.position.z = out[47]; const sp = out[38], w = sp - .088 + Math.abs(out[32]), m = Math.max(Math.abs(out[36] - out[47]), Math.abs(out[37] - out[47])), y = Math.min(.84 - out[33], .112 + Math.sqrt(Math.max(.2, .5170 - w * w - m * m))) + bump; stand(c, sp, out[36], out[37], .84 - y); }
  c.wander = .8 - .55 * clamp(out[45]); c.lx = out[43]; c.ly = out[44]; c.gaze = 0; alive(c, t);
  b.spine.rotation.set(out[29], out[30], out[31] + tilt * .7); b.chest.rotation.x += out[29] * .35; b.chest.rotation.y = out[30] * .5; b.chest.rotation.z = out[31] * .5; b.neck.rotation.set(out[26] * .25, out[27] * .22, out[28] * .3 - tilt * .5); b.head.rotation.set(out[26] * .78, out[27] * .80, out[28] * .75 - tilt * .5);
  b.Lsh.position.y = r.Lsh.y + out[46]; b.Rsh.position.y = r.Rsh.y + out[46];
  if (!o.free) { H(c, 'L', out, 0); H(c, 'R', out, 13); }
  b.mouth.scale.y = out[39]; b.mouth.scale.x = out[40]; b.brow.position.y = r.brow.y + out[41]; b.eyes.scale.y = Math.min(b.eyes.scale.y, out[42]);
}
/* lift the toes of a planted foot */
const TQ = new THREE.Quaternion(), TX = new THREE.Vector3(1, 0, 0); export const toe = (c, side, a) => { if (a > .001) c.b[side + 'ft'].quaternion.multiply(TQ.setFromAxisAngle(TX, -a)); };
export const hands = (c, out) => { H(c, 'L', out, 0); H(c, 'R', out, 13); };
/* reactions: hit() returns the f of a tap target, age() the seconds since then */
export function taps() {
  const at = {}; let now = 0; return { at, set(t) { now = t; }, hit: (k, fx) => () => { at[k] = now; at[k + '#'] = (at[k + '#'] || 0) + 1; audio.fx?.(fx); }, age(k) { const a = k in at ? now - at[k] : 1e3; return a < 0 ? 1e3 : a; }, n: k => at[k + '#'] || 0, busy(k, d) { return this.age(k) < d; } };
}
export const spot = (g, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); g.add(o); return o; };
export const bump = (a, x0, x1, x2, x3) => ss(x0, x1, a) * (1 - ss(x2, x3, a));
/* a bounce that dies away */
export const boing = (a, f = 14, d = 4) => a < 0 || a > 3 ? 0 : Math.sin(a * f) * Math.exp(-a * d);
/* flat bits falling or flying: one draw call. fn(i, d) sets d.position, d.rotation, d.scale */
export function bits(g, geo, mat, n, cols) {
  const m = new THREE.InstancedMesh(geo, mat, n), d = new THREE.Object3D(), c = new THREE.Color(); m.frustumCulled = false; m.userData.nomirror = true; if (cols) for (let i = 0; i < n; i++) m.setColorAt(i, c.set(cols[i % cols.length])); g.add(m);
  m.run = fn => { for (let i = 0; i < n; i++) { fn(i, d); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } m.instanceMatrix.needsUpdate = true; }; return m;
}
export const fract = x => x - Math.floor(x), rnd = (i, k = 1) => fract(Math.sin(i * 91.7 * k + 3.1 * k) * 43758.5453);
export { audio };
/* the same arms, for a body that has turned by a on the spot */
export function turned(o, a) { const s = Math.sin(a), k = Math.cos(a), t = v => [v[0] * k + v[2] * s, v[1], v[2] * k - v[0] * s], r = { ...o }; for (const e of ['L', 'R']) if (o[e]) r[e] = o[e].map(v => Array.isArray(v) ? t(v) : v); return r; }
/* Baked rooms keep a black mark where a thing stood that now moves. This paints clean floor over it, copied from a clean place in the same bake.
   at: [x, z, width, depth]; from(x, z) -> [x, z] says where each point's colour comes from, shade(x, z) an optional brightness */
export function heal(g, r, at, from, N = 40, M = N, shade = null, y = .029) {
  let q = null; r.nodes.static.traverse(o => { if (o.isMesh) q = o; }); const im = r.tex.image, [X, Z, W, H] = at, S = 1024; if (!q || !im) return null;
  const c0 = r.px ||= (() => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, S, S); return x.getImageData(0, 0, S, S).data; })();
  const P = [], A = q.geometry.attributes, a = A.position.array, u = A.uv.array, ix = q.geometry.index.array, k = q.scale.x / 65535, lo = q.position; let x0 = 9, x1 = -9, z0 = 99, z1 = -99;
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const p = from(X + ((i + .5) / N - .5) * W, Z + ((j + .5) / M - .5) * H); P.push(p); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  const T = []; for (let i = 0; i < ix.length; i += 3) { const p = [0, 1, 2].map(n => ix[i + n]), yy = Math.max(a[p[0] * 4 + 1], a[p[1] * 4 + 1], a[p[2] * 4 + 1]) * k + lo.y; if (yy > .06) continue; const xs = p.map(n => a[n * 4] * k + lo.x), zs = p.map(n => a[n * 4 + 2] * k + lo.z); if (Math.max(...xs) < x0 || Math.min(...xs) > x1 || Math.max(...zs) < z0 || Math.min(...zs) > z1) continue; const D = (zs[1] - zs[2]) * (xs[0] - xs[2]) + (xs[2] - xs[1]) * (zs[0] - zs[2]); if (Math.abs(D) > 1e-9) T.push([yy, xs, zs, p, D]); }
  T.sort((a, b) => b[0] - a[0]); const c = document.createElement('canvas'); c.width = N; c.height = M; const x = c.getContext('2d'), I = x.createImageData(N, M);
  P.forEach((p, n) => { for (const [, xs, zs, v, D] of T) { const l0 = ((zs[1] - zs[2]) * (p[0] - xs[2]) + (xs[2] - xs[1]) * (p[1] - zs[2])) / D, l1 = ((zs[2] - zs[0]) * (p[0] - xs[2]) + (xs[0] - xs[2]) * (p[1] - zs[2])) / D, l2 = 1 - l0 - l1; if (l0 < -.001 || l1 < -.001 || l2 < -.001) continue; const U = (u[v[0] * 2] * l0 + u[v[1] * 2] * l1 + u[v[2] * 2] * l2) / 65535, V = (u[v[0] * 2 + 1] * l0 + u[v[1] * 2 + 1] * l1 + u[v[2] * 2 + 1] * l2) / 65535, o = (Math.min(S - 1, Math.floor((1 - V) * S)) * S + Math.min(S - 1, Math.floor(U * S))) * 4, i = n % N, j = Math.floor(n / N), e = shade ? shade(X + ((i + .5) / N - .5) * W, Z + ((j + .5) / M - .5) * H) : 1; for (let m = 0; m < 3; m++) I.data[n * 4 + m] = c0[o + m] * e; const dx = Math.abs((i + .5) / N * 2 - 1), dz = Math.abs((j + .5) / M * 2 - 1); I.data[n * 4 + 3] = 255 * (shade ? ss(1, .82, dx) * ss(1, .94, dz) : ss(1, .72, Math.hypot(dx, dz))); break; } });
  x.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); m.position.set(X, y, Z); m.userData.nomirror = true; m.renderOrder = -1; g.add(m); return m;
}
/* a soft dark patch that travels with a thing */
export function shadow(w, d, k = .6) { return new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: k } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying vec2 u;void main(){vec2 q=max(abs(u)-.45,0.)/.55;gl_FragColor=vec4(.02,.012,.02,k*pow(max(0.,1.-length(q)),1.4));}' })); }
