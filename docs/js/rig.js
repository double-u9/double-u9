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
export function hand(c, side, x, y, z) { const H = c.b[side + 'ha']; H.parent.updateWorldMatrix(true, false); H.parent.getWorldQuaternion(q1); c.g.getWorldQuaternion(q2); q1.invert().multiply(q2); H.quaternion.copy(q1).multiply(q3.setFromEuler(E.set(x, y, z))); }
/* sitting: hips down, knees bent, feet on the floor */
export function sit(c, h = .46, spread = .1, fwd = .36) { c.b.hips.position.set(0, h + .09, 0); for (const [s, k] of [['L', 1], ['R', -1]]) { reach(c, s, k * spread, .085, fwd, k * .1, .4, 1, true); hand0(c, s); } }
function hand0(c, s) { const H = c.b[s + 'ft']; H.parent.updateWorldMatrix(true, false); H.parent.getWorldQuaternion(q1); c.g.getWorldQuaternion(q2); H.quaternion.copy(q1.invert().multiply(q2)); }
export function stand(c, spread = .1, lz = 0, rz = 0, drop = 0) { c.b.hips.position.y = .84 - drop; reach(c, 'L', spread, .085, lz, .1, 0, 1, true); hand0(c, 'L'); reach(c, 'R', -spread, .085, rz, -.1, 0, 1, true); hand0(c, 'R'); }
/* breathing, blinking and tiny shifts, so nobody is ever a statue */
export function alive(c, t, k = 1) {
  const s = c.seed ?? (c.seed = Math.random() * 20), b = c.b; b.chest.rotation.x = Math.sin(t * 1.5 + s) * .014 * k; b.chest.scale.setScalar(1 + Math.sin(t * 1.5 + s) * .008);
  const u = ((t + s * 1.7) % 3.7), bl = u < .14 ? Math.abs(u / .07 - 1) : 1; b.eyes.scale.y = Math.max(.06, bl);
}
export function rot(b, x, y = 0, z = 0) { b.rotation.set(x, y, z); }
