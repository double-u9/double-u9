// Acting: springs under every pose, so eyes lead, heads follow and hands arrive a little late. Plus small living props.
import { THREE, clamp, lerp, ss, sign, glow } from './core.js';
import { kit, G } from './props.js';
import { alive, hold } from './rig.js';
import { audio } from './sound.js';
const V = new THREE.Vector3(), W = new THREE.Vector3(), HAND = { L: 12, R: 24 }, N = 36;
export const fx = n => { try { audio.fx?.(n); } catch (e) { } };
export const snap = dt => dt < .002 && !globalThis.__soft;
/* a tap: remembers when it happened; at(t) = seconds since then, 99 when idle */
export const tapper = (sound, max = 4) => { const o = { hit: 0, n: 0, q: 0, t0: null, f() { o.hit = 1; o.n++; if (sound) fx(sound); }, at(t) { if (o.hit) { o.hit = 0; o.t0 = t; o.q = 0; } const u = o.t0 == null ? 99 : t - o.t0; return u < 0 || u > max ? 99 : u; }, cue(u, a, name) { const k = 1 << (a * 5 | 0); if (u < 90 && u >= a && !(o.q & k)) { o.q |= k; if (u < a + .3) fx(name); } } }; return o; };
/* on for a while, soft at both ends */
export const pulse = (u, a, b, r = .35) => ss(a, a + r, u) * (1 - ss(b - r, b, u));
/* one performer. Set targets every frame, then end(). Pose = [palm, fingers, palm facing, elbow, gap] in the performer's own space */
export function act(c) {
  const x = new Float32Array(N), v = new Float32Array(N), g = new Float32Array(N), w = new Float32Array(N).fill(8), o = { L: [0, 0, 0, 0], R: [0, 0, 0, 0] }, pole = { L: null, R: null }, pl = { L: [0, 0, 0], R: [0, 0, 0] }; let first = true, py = 0, bl = -9, Y = 0, P = 0, time = 0, turn = .22;
  w.fill(5, 0, 3); w.fill(8, 3, 6); w.fill(9, 6, 11); g[9] = 1; c.gaze = true; const seed = (c.seed ??= Math.random() * 20), P3 = [0, 0, 0], F3 = [0, 0, 0], N3 = [0, 0, 0];
  const A = {
    c, begin(t) { time = t; g.fill(0, 0, 9); g[9] = 1; g[10] = 0; Y = 0; P = .06; turn = .22; o.L.fill(0); o.R.fill(0); return A; },
    /* look at a place in the station */
    look(X, Yy, Z, tw = .22) { V.setFromMatrixPosition(c.b.head.matrixWorld); c.g.worldToLocal(V); V.y += .10; W.set(X, Yy, Z).applyMatrix4(c.g.parent.matrixWorld); c.g.worldToLocal(W); W.sub(V); Y = Math.atan2(W.x, W.z); P = Math.atan2(-W.y, Math.hypot(W.x, W.z)); turn = tw; return A; },
    cam(s, tw) { const p = s.cam.position; W.copy(p); c.g.parent.worldToLocal(W); return A.look(W.x, W.y, W.z, tw); },
    at(q, tw) { V.setFromMatrixPosition(q.b.head.matrixWorld); c.g.parent.worldToLocal(V); return A.look(V.x, V.y + .10, V.z, tw); },
    body(lean = 0, yaw = 0, side = 0) { g[0] = lean; g[1] = yaw; g[2] = side; return A; },
    tilt(r) { g[5] = r; return A; }, nod(p) { g[10] = p; return A; },
    mood(smile = 0, jaw = 0, brow = 0, open = 1) { g[6] = smile; g[7] = jaw; g[8] = brow; g[9] = open; return A; },
    hand(s, p, sp = 9) { const i = HAND[s]; for (let k = 0; k < 3; k++) { g[i + k] = p[0][k]; g[i + 3 + k] = p[1][k]; g[i + 6 + k] = p[2][k]; const q = p[3] ? p[3][k] : k ? (k === 1 ? -.8 : -.1) : s === 'L' ? 1 : -1; pl[s][k] = first ? q : pl[s][k] + (q - pl[s][k]) * .12; } g[i + 9] = p[4] || 0; w.fill(sp, i, i + 10); pole[s] = pl[s]; return A; },
    /* small quick motion on top (typing, waving), only once the hand has arrived */
    off(s, X, Yy = 0, Z = 0, f = 0) { o[s][0] = X; o[s][1] = Yy; o[s][2] = Z; o[s][3] = f; return A; },
    wave(s, t, p, k = 1) { A.hand(s, p, 8); const q = Math.sin(t * 9) * .055 * k; return A.off(s, q, 0, 0, q * 5); },
    end(dt) {
      const hit = first || snap(dt); if (Math.abs(Y - py) > .30 && !hit) bl = time; py = Y;
      const by = clamp(Y * turn, -.35, .35); g[1] += by; g[3] = clamp((Y - g[1]) * .84, -1.1, 1.1); g[4] = clamp((P - g[0]) * .8, -.55, .60);
      if (hit) { x.set(g); v.fill(0); } else { const n = dt > .02 ? 2 : 1, h = dt / n; for (let j = 0; j < n; j++) for (let i = 0; i < N; i++) { const k = w[i], z = i < 3 ? .9 : i < 12 ? .82 : .76; v[i] += ((g[i] - x[i]) * k * k - 2 * z * k * v[i]) * h; x[i] += v[i] * h; } }
      const b = c.b; alive(c, time, .8); b.spine.rotation.set(x[0], x[1], x[2]); b.neck.rotation.set(x[4] * .3, x[3] * .36, x[5] * .4); b.head.rotation.set(x[4] * .7 + x[10], x[3] * .64, x[5] * .6);
      const n = Math.floor((time + seed) / 1.3), jx = Math.sin(n * 91.7 + seed) * .05, jy = Math.sin(n * 47.3 + seed) * .03;
      c.look?.(clamp(Y - x[1] - x[3] + jx, -.46, .46), clamp(P - x[0] - x[4] - x[10] + jy, -.30, .30));
      const u = time - bl, q = u >= 0 && u < .18 ? Math.abs(u / .09 - 1) : 1; b.eyes.scale.y = Math.min(b.eyes.scale.y, q, 1) * Math.max(.04, x[9]) * (1 - .10 * clamp(x[6]));
      const sm = clamp(x[6], 0, 1.2); b.mouth.scale.x = 1 + .26 * sm; c.smile?.(sm); const jw = Math.max(0, x[7]); if (c.jaw) c.jaw(Math.min(.26, jw * .22 + (sm > .55 ? (sm - .55) * .09 : 0))); else b.mouth.scale.y = 1 + jw * 2; b.brow.position.y = c.rest.brow.y + .0035 + .009 * x[8];
      for (const s of ['L', 'R']) if (pole[s]) { const i = HAND[s], d = Math.hypot(g[i] - x[i], g[i + 1] - x[i + 1], g[i + 2] - x[i + 2]), near = clamp(1.15 - d * 6), arc = Math.min(.10, d * .22);
        for (let k = 0; k < 3; k++) { P3[k] = x[i + k] + o[s][k] * near; F3[k] = x[i + 3 + k]; N3[k] = x[i + 6 + k]; } P3[2] += arc; F3[0] += o[s][3] * near; const l = Math.hypot(F3[0], F3[1], F3[2]); if (l < .6) F3[2] += .6 - l; const l2 = Math.hypot(N3[0], N3[1], N3[2]); if (l2 < .5) N3[0] += (s === 'L' ? -1 : 1) * (.5 - l2);
        hold(c, s, P3, F3, N3, pole[s], x[i + 9]); }
      first = false; return A;
    }
  }; return A;
}
export const say = t => .25 + .75 * Math.abs(Math.sin(t * 9.5) * Math.sin(t * 3.7 + 1));
/* move parts of a baked room in the vertex shader: code gets `w` (place in the station) and adds to `d` */
export function warp(r, g, code) {
  const u = { wt: { value: 0 }, wa: { value: new THREE.Vector4(-9, -9, -9, -9) }, wx: { value: 0 } }, m = r.mat;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wt,wx;uniform vec4 wa;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{vec3 w=(modelMatrix*vec4(transformed,1.)).xyz;w.x-=wx;vec3 d=vec3(0.);${code}\ntransformed+=d/length(modelMatrix[0].xyz);}`); };
  m.customProgramCacheKey = () => code; m.needsUpdate = true; u.tick = t => { u.wt.value = t; u.wx.value = g.position.x; }; return u;
}
/* small birds: one body, two wings, three draw calls for the whole flock */
export function birds(n, body = '#8d99b8', wing = '#6c7896', belly = '#d9dee9', beak = '#f0a92a') {
  const b0 = kit([[G.sph(.050, 12, 9), body, 0, .062, 0, .25, 0, 0, .82, .86, 1.35], [G.sph(.040, 10, 8), belly, 0, .054, .020, .2, 0, 0, .85, .85, 1.2], [G.sph(.034, 12, 9), wing, 0, .094, .044, .5, 0, 0, .86, 1.25, .9], [G.sph(.030, 12, 9), body, 0, .124, .060], [G.cyl(.001, .010, .026, 6), beak, 0, .115, .098, Math.PI / 2], [G.sph(.0058, 6, 5), '#14161f', .024, .126, .074], [G.sph(.0058, 6, 5), '#14161f', -.024, .126, .074], [G.box(.050, .008, .075), wing, 0, .070, -.090, -.12], [G.cyl(.0035, .0035, .034, 5), beak, .016, .016, .004], [G.cyl(.0035, .0035, .034, 5), beak, -.016, .016, .004]]), w0 = s => kit([[G.sph(.05, 12, 6), body, s * .050, 0, -.004, 0, s * .15, 0, 1.15, .14, .92], [G.sph(.05, 12, 6), wing, s * .100, 0, -.026, 0, s * .55, 0, 1.25, .11, .70]]);
  const mk = m => { const q = new THREE.InstancedMesh(m.geometry, m.material, n); q.frustumCulled = false; return q; }, B = mk(b0), L = mk(w0(1)), R = mk(w0(-1)), g = new THREE.Group(), o = new THREE.Object3D(), w = new THREE.Object3D(), M = new THREE.Matrix4(); g.add(B, L, R); o.rotation.order = 'YXZ';
  g.put = (i, x, y, z, yaw, flap = 0, nod = 0, k = 1) => { o.position.set(x, y, z); o.rotation.set(nod, yaw, 0); o.scale.setScalar(k); o.updateMatrix(); B.setMatrixAt(i, o.matrix); for (const [q, s] of [[L, 1], [R, -1]]) { w.position.set(s * .030, .078, .004); w.rotation.set(0, flap === 0 ? -s * 1.15 : 0, flap === 0 ? -s * .55 : s * flap); w.updateMatrix(); q.setMatrixAt(i, M.multiplyMatrices(o.matrix, w.matrix)); } };
  g.done = () => { B.instanceMatrix.needsUpdate = L.instanceMatrix.needsUpdate = R.instanceMatrix.needsUpdate = true; }; return g;
}
/* the station cat: ink blue with cream socks and a gold tag */
export function cat() {
  const g = new THREE.Group(), K = '#28304f', S = '#f4e6cc', body = kit([[G.sph(.095, 18, 14), K, 0, .115, -.02, .35, 0, 0, .92, 1.22, 1.08], [G.sph(.060, 14, 10), S, 0, .155, .062, .1, 0, 0, .80, 1.15, .62], [G.sph(.060, 12, 9), K, .062, .050, .012, 0, 0, 0, .75, .82, 1.25], [G.sph(.060, 12, 9), K, -.062, .050, .012, 0, 0, 0, .75, .82, 1.25], [G.cyl(.020, .024, .15, 10), K, .036, .085, .078], [G.cyl(.020, .024, .15, 10), K, -.036, .085, .078], [G.sph(.026, 10, 8), S, .036, .018, .090, 0, 0, 0, 1, .72, 1.3], [G.sph(.026, 10, 8), S, -.036, .018, .090, 0, 0, 0, 1, .72, 1.3]]);
  const ear = s => [[G.cyl(.001, .030, .058, 4), K, s * .043, .066, -.004, -.10, .7, -s * .28, 1, 1, .7], [G.cyl(.001, .018, .036, 4), '#e79a92', s * .042, .062, .008, -.10, .7, -s * .28, 1, 1, .6]];
  const head = new THREE.Group(); head.add(kit([[G.sph(.072, 20, 14), K, 0, 0, 0, 0, 0, 0, 1.06, .90, .92], [G.sph(.026, 12, 9), S, .017, -.022, .054, 0, 0, 0, 1, .8, .8], [G.sph(.026, 12, 9), S, -.017, -.022, .054, 0, 0, 0, 1, .8, .8], [G.sph(.0075, 8, 6), '#e79a92', 0, -.008, .078, 0, 0, 0, 1.3, .9, .8], ...ear(1), ...ear(-1), ...[1, -1].flatMap(s => [0, 1].map(i => [G.box(.050, .0012, .0012), '#fff3d8', s * .056, -.020 - i * .009, .058, 0, s * -.35, s * (.10 - i * .22)])), [G.tor(.052, .008, 6, 20), '#f0a92a', 0, -.060, -.006, Math.PI / 2 - .15], [G.cyl(.013, .013, .004, 12), '#ffd27a', 0, -.082, .052, Math.PI / 2]])); head.position.set(0, .268, .048);
  const eyes = kit([1, -1].flatMap(s => [[G.sph(.0165, 12, 9), '#ffc93f', s * .029, .010, .053], [G.sph(.0085, 8, 7), '#0c0f1c', s * .0295, .010, .0650, 0, 0, 0, .62, 1.25, .6], [G.sph(.003, 5, 4), '#ffffff', s * .0265, .0155, .0695]])); head.add(eyes); const shut = kit([1, -1].map(s => [G.tor(.013, .0024, 5, 10, Math.PI), '#0c0f1c', s * .029, .006, .066])); shut.visible = false; head.add(shut);
  /* tail: rings pushed along a curve */
  const T = 9, RN = 7, tg = new THREE.CylinderGeometry(1, 1, 1, RN, T - 1, false), tp = tg.attributes.position, col = new Float32Array(tp.count * 3), a = new THREE.Color(K), b = new THREE.Color(S), base = []; for (let i = 0; i < tp.count; i++) { const u = .5 + tp.getY(i); base.push([tp.getX(i), u, tp.getZ(i)]); const q = u > .80 ? b : a; col.set([q.r, q.g, q.b], i * 3); } tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); const tail = new THREE.Mesh(tg, body.material); tail.position.set(0, .035, -.11); tail.frustumCulled = false; g.add(body, head, tail);
  const X = new Float32Array(T + 1), Y = new Float32Array(T + 1);
  g.tick = (t, up = 0) => { let x = 0, y = 0, an = 1.25 - up * 1.0; for (let i = 0; i < T; i++) { X[i] = x; Y[i] = y; an += (.10 + .34 * Math.sin(t * 1.5 - i * .55)) * (i / T) * (1 - .4 * up) - (i < 4 ? .22 : 0) * (1 - up); x += Math.sin(an) * .036; y += Math.cos(an) * .036; }
    for (let i = 0; i < base.length; i++) { const q = base[i], k = Math.min(T - 1, Math.round(q[1] * (T - 1))), r = .019 * (1 - .35 * q[1]) * (k === T - 1 ? .7 : 1); tp.setXYZ(i, X[k] + q[0] * r, Math.max(-.018, Y[k] + (q[1] === 1 ? .006 : 0)) + r * .6 * Math.abs(q[2]) * 0 + r * .9 + q[0] * r * .2, q[2] * r - .01); } tp.needsUpdate = true;
    const bk = (t % 4.3) < .16 || g.happy > .5; eyes.visible = !bk; shut.visible = bk; body.scale.y = 1 + .012 * Math.sin(t * 2.2); };
  g.head = head; g.body = body; g.happy = 0; return g;
}
/* soft heart, note or star that drifts up: k = 0 heart, 1 star, 2 music note */
export function puffs(n, k, col, s = .11) {
  const m = sign(1, 1, 96, x => { x.clearRect(0, 0, 1, 1); x.fillStyle = x.strokeStyle = '#fff'; x.beginPath(); if (k === 0) { x.moveTo(.5, .86); x.bezierCurveTo(.02, .50, .12, .12, .34, .14); x.bezierCurveTo(.44, .15, .50, .24, .50, .30); x.bezierCurveTo(.50, .24, .56, .15, .66, .14); x.bezierCurveTo(.88, .12, .98, .50, .5, .86); x.fill(); } else if (k === 1) { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? .19 : .45; x.lineTo(.5 + Math.cos(a) * r, .5 + Math.sin(a) * r); } x.fill(); } else { x.ellipse(.34, .76, .15, .115, -.3, 0, 7); x.fill(); x.lineWidth = .07; x.beginPath(); x.moveTo(.465, .74); x.lineTo(.465, .14); x.quadraticCurveTo(.56, .30, .78, .36); x.stroke(); } }, { alpha: true }), g = new THREE.Group();
  for (let i = 0; i < n; i++) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: m.material.map, color: Array.isArray(col) ? col[i % col.length] : col, transparent: true, depthWrite: false, toneMapped: false })); q.renderOrder = 6; g.add(q); }
  /* u = seconds since the burst */
  g.play = (u, x, y, z, w = .3, h = .6, life = 1.8) => { g.visible = u < life + n * .14; if (!g.visible) return; g.children.forEach((q, i) => { const a = (u - i * .13) / life, on = a > 0 && a < 1; q.visible = on; if (!on) return; const e = 1 - (1 - a) * (1 - a); q.position.set(x + Math.sin(i * 2.4) * w * e + .03 * Math.sin(a * 9 + i), y + h * e, z + .05); q.scale.setScalar(s * (.8 + .4 * Math.sin(i * 7)) * Math.min(1, a * 6)); q.material.rotation = .3 * Math.sin(a * 6 + i); q.material.opacity = 1 - ss(.6, 1, a); }); };
  g.visible = false; g.userData.nomirror = true; return g;
}
/* a ring of light that runs out over a floor or table */
export function ring(col) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col) }, u: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float u;varying vec2 q;void main(){float r=length(q);gl_FragColor=vec4(c*smoothstep(.12,.0,abs(r-u))*(1.-u)*1.3,1.);}' })); m.visible = false; m.userData.nomirror = true; m.play = u => { m.visible = u >= 0 && u < 1; m.material.uniforms.u.value = 1 - (1 - u) * (1 - u); }; return m; }
