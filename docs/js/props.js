// Things people hold: small merged meshes, one draw call each, lit like the characters.
import { THREE, CM, sign, rr } from './core.js';
const T = THREE, m4 = new T.Matrix4(), qq = new T.Quaternion(), eu = new T.Euler();
/* parts: [geometry, colour, x,y,z, rx,ry,rz, sx,sy,sz] */
export function kit(parts) {
  const P = [], N = [], C = [], I = []; let o = 0; const col = new T.Color();
  for (const [g0, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx] of parts) {
    const g = g0.clone(); m4.compose(new T.Vector3(x, y, z), qq.setFromEuler(eu.set(rx, ry, rz)), new T.Vector3(sx, sy, sz)); g.applyMatrix4(m4); col.set(c);
    const p = g.attributes.position, n = g.attributes.normal, ix = g.index; P.push(...p.array); N.push(...n.array); for (let i = 0; i < p.count; i++) C.push(col.r, col.g, col.b);
    if (ix) for (const v of ix.array) I.push(v + o); else for (let i = 0; i < p.count; i++) I.push(i + o); o += p.count;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I);
  return new T.Mesh(g, CM);
}
export const G = {
  box: (w, h, d) => new T.BoxGeometry(w, h, d), cyl: (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n), sph: (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b), tor: (r, t, a = 6, b = 20, k) => new T.TorusGeometry(r, t, a, b, k),
  shape(pts, d, bev = .006) { const s = new T.Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).concat([pts[0]]).map(p => new T.Vector2(...p))); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 16 }); g.translate(0, 0, -d / 2); return g; },
  slab(w, h, d, r) { const s = new T.Shape(); const x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -d / 2); return g; }
};
/* neck points along +x, strings face +z */
export function guitar(body, bass = false) {
  const L = bass ? .74 : .62, o = [[.13, .10], [.20, .155], [.10, .12], [-.02, .10], [-.13, .165], [-.24, .10], [-.25, -.04], [-.17, -.16], [-.03, -.115], [.08, -.13], [.155, -.13], [.12, -.02]];
  const a = [[G.shape(o, .035), body], [G.box(L, .048, .022), '#d2a468', L / 2 + .06, 0, .012], [G.box(L - .05, .042, .008), '#2a1712', L / 2 + .07, 0, .026], [G.shape([[-.02, -.020], [.05, -.030], [.13, -.026], [.17, -.004], [.165, .040], [.12, .052], [.05, .046], [-.01, .026]], .012, .003), body, L + .075, .004, .010], [G.box(.007, .044, .012), '#f4ead8', L + .046, 0, .029], [G.shape([[.10, .06], [.02, .06], [-.10, .02], [-.12, -.08], [-.02, -.07], [.06, -.06]], .004, .002), '#f4ead8', 0, 0, .026], [G.box(.02, .07, .014), '#15161c', .045, 0, .034], [G.box(.02, .07, .014), '#15161c', -.03, 0, .034], [G.box(.03, .08, .016), '#c9ced8', -.105, 0, .032]];
  const n = bass ? 4 : 6, gap = bass ? .0105 : .0066, x0 = -.105, x1 = L + .046;
  for (let i = 0; i < 14; i++) { const x = x1 - (x1 - x0) * (1 - Math.pow(2, -(i + 1) / 12)); if (x > .10) a.push([G.box(.0032, .042, .002), '#c9ced8', x, 0, .0312]); if ([2, 4, 6, 8, 11].includes(i)) { const q = x1 - (x1 - x0) * (1 - Math.pow(2, -(i + .5) / 12)); a.push([G.cyl(.0055, .0055, .001, 10), '#f4ead8', q, 0, .0306, Math.PI / 2]); } }
  for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * gap, t = bass ? .0030 - i * .0003 : .0024 - i * .0002, px = L + .085 + (bass ? .030 : .021) * i, py = .012 + .003 * i, d = Math.hypot(px - x1, py - y);
    a.push([G.box(x1 - x0, t, t), '#eef1f5', (x0 + x1) / 2, y, .040], [G.box(d, t, t), '#eef1f5', (x1 + px) / 2, (y + py) / 2, .032, 0, .10, Math.atan2(py - y, px - x1)], [G.cyl(.0048, .0048, .022, 8), '#d9dee6', px, py, .022, Math.PI / 2], [G.cyl(.0022, .0022, .034, 5), '#d9dee6', px, .058, .008], [G.sph(.0085, 8, 6), '#d9dee6', px, .076, .008, 0, 0, 0, 1, 1.2, .55]); }
  for (let i = 0; i < 3; i++) a.push([G.cyl(.011, .011, .012, 8), '#15161c', -.14 - i * .025, -.085 + i * .028, .032, Math.PI / 2]);
  return kit(a);
}
export const mic = () => kit([[G.cyl(.018, .012, .14), '#16181f', 0, -.05], [G.sph(.033), '#aeb6c2', 0, .035], [G.tor(.032, .005), '#e0a040', 0, .02, 0, Math.PI / 2]]);
export const sticks = () => kit([[G.cyl(.006, .009, .36, 6), '#e6c48c', 0, .10], [G.sph(.010, 6, 5), '#e6c48c', 0, .285]]);
/* phone: draw(ctx,w,h,...) paints its screen; screen faces +z */
export function phone(draw, col = '#15181f') { const g = new T.Group(); g.add(kit([[G.slab(.098, .196, .014, .016), col], [G.box(.03, .03, .006), '#2b303c', -.026, .072, -.009], [G.cyl(.009, .009, .004, 10), '#8fb4ff', -.026, .075, -.012, Math.PI / 2]])); const s = sign(.088, .184, 1500, draw); s.position.z = .0085; g.add(s); g.screen = s; return g; }
export const headset = c => kit([[G.tor(.158, .010, 6, 22, Math.PI), c], [G.cyl(.045, .045, .03, 16), c, .160, 0, 0, 0, 0, Math.PI / 2], [G.cyl(.045, .045, .03, 16), c, -.160, 0, 0, 0, 0, Math.PI / 2]]);
/* a scatter of flat things flying along a path: f(i,u) -> [x,y,z] */
export function flock(n, w, h, draw, px = 900) {
  const s = sign(w, h, px, draw), m = new T.InstancedMesh(new T.PlaneGeometry(w, h, 5, 1), new T.MeshBasicMaterial({ map: s.material.map, side: 2, toneMapped: false }), n); m.frustumCulled = false;
  { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + .5) * Math.PI * 1.4) * h * .22); }
  const d = new T.Object3D(); m.put = (i, x, y, z, rx, ry, rz, k = 1) => { d.position.set(x, y, z); d.rotation.set(rx, ry, rz); d.scale.setScalar(Math.max(k, 1e-4)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }; m.done = () => { m.instanceMatrix.needsUpdate = true; }; for (let i = 0; i < n; i++) m.put(i, 0, -9, 0, 0, 0, 0, 0); m.done(); return m;
}
/* a floating card drawn in the browser, with rounded transparent corners */
export function card(w, h, draw, px = 420, bg = '#0b1f20', edge = '#2dffbf') { const m = sign(w, h, px, (x, W, H, ...a) => { rr(x, .012, .012, W - .024, H - .024, Math.min(W, H) * .14); x.fillStyle = bg; x.fill(); x.lineWidth = .010; x.strokeStyle = edge; x.stroke(); draw(x, W, H, ...a); }, { alpha: true }); m.renderOrder = 5; return m; }
export function put(o, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); return o; }
