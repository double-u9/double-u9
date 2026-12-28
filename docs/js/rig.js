// Posing: bones keep their modelled offsets, so a pose is just rotations.
import { THREE } from './core.js';
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion();
const a1 = v(), a2 = v(), a3 = v(), a4 = v(), q1 = q(), q2 = q(), q3 = q(), M = new THREE.Matrix4();
/* put a hand (or foot) somewhere: target and elbow hint in the character's own space */
export function reach(c, side, tx, ty, tz, px = 0, py = -1, pz = -.3, leg = false, twist = 0) {
  const b = c.b, U = b[side + (leg ? 'th' : 'sh')], F = b[side + (leg ? 'kn' : 'el')], H = b[side + (leg ? 'ft' : 'ha')];
  c.g.updateWorldMatrix(true, false); U.parent.updateWorldMatrix(true, false);
  M.copy(c.g.matrixWorld).invert().multiply(U.parent.matrixWorld); M.decompose(a1, q1, a2); // parent in character space
  const S = a3.copy(U.position).applyMatrix4(M).clone(), u0 = F.position.clone(), f0 = H.position.clone(), L1 = u0.length(), L2 = f0.length();
  const T = a4.set(tx, ty, tz).sub(S); let d = T.length(); const mx = L1 + L2 - .004; if (d > mx) { T.multiplyScalar(mx / d); d = mx; } d = Math.max(d, .06); T.normalize();
  const ca = THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  const pole = v().set(px, py, pz); pole.addScaledVector(T, -pole.dot(T)).normalize();
  const e = v().copy(T).multiplyScalar(ca * L1).addScaledVector(pole, sa * L1), w = v().copy(T).multiplyScalar(d).sub(e).normalize(); e.normalize();
  q2.setFromUnitVectors(u0.normalize(), e); if (twist) q2.premultiply(q3.setFromAxisAngle(e, twist)); U.quaternion.copy(q1).invert().multiply(q2);
  q3.setFromUnitVectors(f0.normalize(), w); F.quaternion.copy(q2).invert().multiply(q3); return H;
}
/* point a hand: rotation given in character space */
const E = new THREE.Euler();
/* hand orientation in the character's space. The forearm takes most of the twist and the wrist never folds past what a wrist can do. */
const QF = new THREE.Quaternion(), QW = new THREE.Quaternion(), QT = new THREE.Quaternion(), QS = new THREE.Quaternion(), QH = new THREE.Quaternion(), AX = new THREE.Vector3(), I4 = new THREE.Quaternion();
function wrist(c, side, q, max) {
  const H = c.b[side + 'ha'], F = c.b[side + 'el']; F.updateWorldMatrix(true, false); F.getWorldQuaternion(QF); c.g.getWorldQuaternion(QW); QF.invert().multiply(QW).multiply(q); if (QF.w < 0) QF.set(-QF.x, -QF.y, -QF.z, -QF.w);
  AX.copy(H.position).normalize(); const p = AX.x * QF.x + AX.y * QF.y + AX.z * QF.z; let tw = 2 * Math.atan2(p, QF.w); if (tw > Math.PI) tw -= 2 * Math.PI; if (tw < -Math.PI) tw += 2 * Math.PI;
  QT.setFromAxisAngle(AX, tw); QS.copy(QF).multiply(QH.copy(QT).invert()); if (QS.w < 0) QS.set(-QS.x, -QS.y, -QS.z, -QS.w); const sw = 2 * Math.acos(Math.min(1, QS.w)); if (sw > max) QS.slerp(I4, 1 - max / sw);
  const t2 = THREE.MathUtils.clamp(tw, -2.2, 2.2), fa = t2 * .62; F.quaternion.multiply(QH.setFromAxisAngle(AX, fa)); H.quaternion.setFromAxisAngle(AX, -fa).multiply(QS).multiply(QH.setFromAxisAngle(AX, t2));
}
export function hand(c, side, x, y, z, max = .95) { wrist(c, side, QH.setFromEuler(E.set(x, y, z)).clone(), max); }
/* rest frame of a hand: fingers, palm, and the thumb side is +z */
const REST = s => { const d = new THREE.Vector3(s * .62, -.76, .10).normalize(), n = new THREE.Vector3(-s * .76, -.62, 0); n.addScaledVector(d, -n.dot(d)).normalize(); return { d, n, m: new THREE.Matrix4().makeBasis(d, n, new THREE.Vector3().crossVectors(d, n)) }; }, RS = { L: REST(1), R: REST(-1) };
const f1 = new THREE.Vector3(), n1 = new THREE.Vector3(), c1 = new THREE.Vector3(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), o1 = new THREE.Quaternion();
/* put the middle of the palm at P, fingers along F, palm facing N (all in the character's space); gap = how far the palm stays from P */
export function hold(c, side, P, F, N, pole = null, gap = 0, max = 1.15) {
  const s = side === 'L' ? 1 : -1; f1.fromArray(F).normalize(); n1.fromArray(N); n1.addScaledVector(f1, -n1.dot(f1)).normalize(); c1.crossVectors(f1, n1); m1.makeBasis(f1, n1, c1).multiply(m2.copy(RS[side].m).transpose()); o1.setFromRotationMatrix(m1); const k = c.hk ?? 1;
  const a = .050 * k, b = (.022 + gap) * k; reach(c, side, P[0] - f1.x * a - n1.x * b, P[1] - f1.y * a - n1.y * b, P[2] - f1.z * a - n1.z * b, ...(pole || [s, -.8, -.1])); wrist(c, side, o1, max);
}
/* seat a thing in the palm: its y axis runs out past the thumb, r = its radius, a = slide towards the fingers, spin about its own axis */
export function inHand(c, side, o, r = .02, a = .052, spin = 0, up = 0, tilt = 0) {
  const R = RS[side], z = new THREE.Vector3(0, 0, 1), x = new THREE.Vector3().crossVectors(z, R.n).normalize(); o.position.copy(R.d).multiplyScalar(a).addScaledVector(R.n, .016 + r).addScaledVector(z, up); o.quaternion.setFromRotationMatrix(m1.makeBasis(x, z, R.n)).multiply(QT.setFromAxisAngle(x.set(0, 0, 1), side === 'L' ? -tilt : tilt)).multiply(QH.setFromAxisAngle(z.set(0, 1, 0), spin)); c.b[side + 'ha'].add(o); return o;
}
/* sitting: hips down, knees bent, feet on the floor */
export function sit(c, h = .46, spread = .1, fwd = .36) { c.b.hips.position.set(0, h + .09, 0); for (const [s, k] of [['L', 1], ['R', -1]]) { reach(c, s, k * spread, .085, fwd, k * .1, .4, 1, true); hand0(c, s); } }
/* a soft contact shadow under each shoe, so nobody seems to hover */
let sole = null; const SG = new THREE.PlaneGeometry(.32, .54).rotateX(-Math.PI / 2);
function hand0(c, s) {
  const H = c.b[s + 'ft']; H.parent.updateWorldMatrix(true, false); H.parent.getWorldQuaternion(q1); c.g.getWorldQuaternion(q2); H.quaternion.copy(q1.invert().multiply(q2));
  sole ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float d=length(vec2(max(abs(u.x)-.12,0.)/.88,max(abs(u.y)-.35,0.)/.65));gl_FragColor=vec4(.03,.01,.03,.92*pow(max(0.,1.-d),1.25));}' });
  const k = 'S' + s; if (!c[k]) { c[k] = new THREE.Mesh(SG, sole); c[k].renderOrder = 1; c[k].userData.nomirror = true; c.g.add(c[k]); }
  H.updateWorldMatrix(true, false); a1.setFromMatrixPosition(H.matrixWorld); c.g.worldToLocal(a1); c[k].position.set(a1.x * 1.03, .006, a1.z + .045); c[k].visible = a1.y < .16;
}
/* the hips come down as far as the stance needs, so both soles stay on the floor */
export function stand(c, spread = .1, lz = 0, rz = 0, drop = 0) { const w = spread - .088, m = Math.max(lz * lz, rz * rz); c.b.hips.position.y = Math.min(.84 - drop, .115 + Math.sqrt(.5170 - w * w - m)); reach(c, 'L', spread, .085, lz, .1, 0, 1, true); hand0(c, 'L'); reach(c, 'R', -spread, .085, rz, -.1, 0, 1, true); hand0(c, 'R'); }
/* breathing, blinking and tiny shifts, so nobody is ever a statue */
export function alive(c, t, k = 1) {
  const s = c.seed ?? (c.seed = Math.random() * 20), b = c.b; b.chest.rotation.x = Math.sin(t * 1.5 + s) * .014 * k; b.chest.scale.setScalar(1 + Math.sin(t * 1.5 + s) * .008);
  const u = ((t + s * 1.7) % 3.7), bl = u < .14 ? Math.abs(u / .07 - 1) : 1; b.eyes.scale.y = c.look ? bl : Math.max(.06, bl);
  if (c.look && !c.gaze) { const n = Math.floor((t + s) / 1.9), r = Math.sin(n * 91.7 + s) * .5, r2 = Math.sin(n * 47.3 + s * 2) * .5, f = Math.min(1, ((t + s) % 1.9) / .07), m = n - 1, o1 = Math.sin(m * 91.7 + s) * .5, o2 = Math.sin(m * 47.3 + s * 2) * .5; c.look((o1 + (r - o1) * f) * .42 * (c.wander ?? 1) + (c.lx || 0), (o2 + (r2 - o2) * f) * .16 + (c.ly || 0)); }
}
export function rot(b, x, y = 0, z = 0) { b.rotation.set(x, y, z); }

/* blend two points or directions */
export const mx3 = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
