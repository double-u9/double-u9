import { THREE, room, cast, motes, glow, sign, font, lerp, ss, loop, clamp, ease } from './core.js';
import { kit, G, put } from './props.js';
import { inHand } from './rig.js';
import { pose, play, over, aim, body, taps, spot, back, boing, bump, rnd, heal, shadow } from './extraB.js';
const D = 22;
/* --- the lights are not ready, so he runs the crossing by hand --- */
const wait = pose({ L: [[.265, .745, .10], [.02, -.80, .60], [-1, 0, 0], [1, -.6, -.2]], R: [[-.190, .855, .095], [.25, -.42, .88], [1, 0, -.25], [-1, -.4, -.5]], p: [-.03, .020, 0, -.03], f: [-.02, .08, .12], h: [0, -.35, .04], m: 1.12, w: 1.18, b: .006 });
const halt = pose({ R: [[-.53, 1.30, .02], [-.10, 1, 0], [-.1, 0, -1], [-1, -.5, .1]], h: [-.04, -.55, -.03], s: [-.03, -.18, .04], p: [.035, .010, -.10, .03], f: [.03, -.05, .13], m: 1.0, w: 1.05, b: -.002, e: .9 }, wait);
const comeA = pose({ R: [[-.44, 1.16, .26], [-.35, .45, .85], [.4, .85, .1], [-1, -.8, 0]], h: [.02, -.50, .06], s: [.02, -.16, .02], p: [-.02, .016, -.12, -.02], m: 1.45, w: 1.2, b: .010 }, wait);
const comeB = pose({ R: [[-.26, 1.30, .34], [.10, .95, .30], [.35, .1, -1], [-1, -.8, 0]], L: [[.30, 1.14, .30], [-.10, .80, .55], [-1, 0, 0], [1, -.7, -.1]], h: [-.02, -.30, -.05], s: [.03, -.10, -.02], p: [.02, .018, -.05, .02], m: 1.55, w: 1.22, b: .010 }, wait);
const fix = pose({ L: [[.43, 1.34, -.10], [.35, .55, -.75], [-.70, .1, -.6], [1, -.5, -.2]], h: [-.14, .72, .05], s: [-.02, .34, -.04], p: [.04, .012, .30, .03], f: [-.04, .06, .12], k: [.3, -.1], m: .98, w: 1.0, b: -.004, e: .8 }, wait);
const shrug = pose({ L: [[.38, 1.06, .26], [.72, .20, .60], [-.55, 0, .3], [1, -.9, 0]], R: [[-.38, 1.06, .26], [-.72, .20, .60], [.1, 1, .1], [-1, -.9, 0]], s: [-.02, 0, .03], h: [.03, 0, .16], p: [0, .012, 0, 0], v: 1, m: 1.5, w: 1.28, b: .018, u: .035, e: .92 }, wait);
const hat1 = pose({ R: [[-.175, 1.585, .135], [.42, .88, -.05], [.45, -.2, -.85], [-1, -.35, .1]], h: [.10, 0, -.10], p: [.02, .015, 0, .02], v: 1, m: 1.7, w: 1.3, b: .012, e: .88 }, wait);
const yes = pose({ R: [[-.24, 1.66, .10], [-.05, 1, .02], [.3, 0, 1], [-1, -.4, 0]], L: [[.25, 1.60, .12], [.10, .95, .25], [-1, 0, .1], [1, -.4, 0]], s: [-.12, 0, 0], h: [-.16, 0, 0], p: [0, .002, 0, 0], v: .4, m: 2.8, w: 1.32, b: .017, u: .025, e: .92 }, wait);
const ears = pose({ R: [[-.165, 1.475, .055], [.25, .95, -.1], [1, 0, -.1], [-1, -.1, .2]], L: [[.200, 1.42, .075], [-.2, .9, .1], [-1, 0, 0], [1, -.1, .2]], s: [.05, 0, 0], h: [.08, 0, .06], p: [0, .045, 0, 0], m: 1.5, w: 1.3, b: .014, u: .03, e: .10 }, wait);
const CUES = [[.2, comeA, .7], [5.2, halt, .5], [7.4, comeB, .7], [12.0, halt, .5], [13.8, fix, .9], [17.6, shrug, .55], [20.0, wait, .8]];
/* which lane may go: 1 left, 2 right */
const phase = q => q > .8 && q < 5.3 ? 1 : q > 8 && q < 12.1 ? 2 : 0;
export const sig = {
  id: 'signal', name: 'Smart Traffic Signal', short: 'Signal',
  light: { sky: '#ffd6a0', ground: '#2c3a6a', hemi: 1.3, key: '#ffe2b8', kp: 2.8, kd: [-2.5, 5, 4], back: '#ffb060', bp: 4, bd: [2, 3, -6], rim: '#ffd48a', gloss: .5 },
  shots: [{ l: [0, 1.75, -.45, 0, 1.75, -5.2, 54], p: [.20, 1.78, .25, .30, 1.84, -5.2, 68] }, { l: [1.95, 1.55, -1.85, 0.45, 1.36, -4.1, 48], p: [1.62, 1.55, -1.75, 0.92, 1.24, -4.1, 57] }],
  async build({ g, floorMat }) {
    const [r, C] = await Promise.all([room('sig', floorMat), cast('c_sig')]); g.add(r.g);
    const m = C.hadi(); g.add(m.g); put(m.g, 1.14, 0, -3.98, 0, .02);
    const hat = kit([[G.sph(.176, 20, 12), '#f5b81f', 0, .165, -.005, 0, 0, 0, 1, .80, 1.08], [G.cyl(.200, .205, .016, 24), '#f5b81f', 0, .118, .018, 0, 0, 0, 1, 1, 1.12], [G.box(.05, .022, .19), '#ffd45e', 0, .298, -.01], [G.cyl(.040, .044, .03, 14), '#2a2e38', 0, .185, .180, Math.PI / 2], [G.cyl(.030, .030, .034, 14), '#fff6d0', 0, .185, .183, Math.PI / 2]]); hat.position.set(0, .062, -.012); hat.rotation.x = -.16; m.b.head.add(hat);
    const span = kit([[G.box(.035, .30, .016), '#c3cbd9', 0, .06, 0], [G.tor(.035, .015, 6, 14, 4.6), '#c3cbd9', 0, .235, 0, 0, 0, 2.4]]); inHand(m, 'L', span, .012, .050);
    const name = sign(2.7, .80, 300, (x, w, h) => { x.fillStyle = '#12141b'; x.fillRect(0, 0, w, h); x.fillStyle = '#f5b81f'; x.beginPath(); x.arc(.34, .34, .215, 0, 7); x.fill(); x.fillStyle = '#12141b'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(800, .31); x.fillText('9', .34, .358); x.textAlign = 'left'; x.fillStyle = '#fff4dc'; x.font = font(800, .235); x.fillText('Smart Traffic Signal', .65, .265); x.font = font(800, .165); x.fillStyle = '#ffb52e'; x.fillText('Coming soon', .655, .50); }); g.add(put(name, 0, 3.68, -5.03));
    /* only the amber lamp blinks, the way a real signal does while it is out of service */
    const L = [['#5dffa0', 0], ['#ffb52e', 1], ['#ff4b3a', 2]].map(([c, j]) => { const o = new THREE.Mesh(new THREE.CircleGeometry(.145, 26), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, toneMapped: false })), h = glow(c, 1.1, 0); o.position.set(1.42, 2.32 + j * .38, -4.27); h.position.set(1.42, 2.32 + j * .38, -4.12); g.add(o, h); return (v) => { o.material.opacity = v; h.material.opacity = v * .8; }; });
    const sp = motes(40, [[1.55, 1.3, -4.3], [1.85, 1.9, -4.1]], '#ffe2a0', .04, [.1, -.9, .2], 1); g.add(sp);
    const NM = ['c0', 'c1', 'c2', 'c3', 'c4'], hl = NM.map(n => { const o = glow('#fff0c0', 1, .8); o.scale.set(.95, .42, 1); r.nodes[n].add(o); o.position.set(0, .205, .54); return o; });
    const spin = [[-2.75, -3.35, 16], [2.85, -3.45, -16]].flatMap(([x, z, ry]) => [-1, 1].map(k => { const a = ry * Math.PI / 180, o = glow('#ffab2e', .95, .8); o.position.set(x + k * .62 * Math.cos(a), 1.12, z - k * .62 * Math.sin(a) + .05); g.add(o); return o; }));
    const dust = motes(80, [[-4, .3, -7], [4, 4.6, -1]], '#ffdca0', .032, [.05, .02, .02], .5); g.add(dust);
    /* evening traffic far down the avenue */
    const far = Array.from({ length: 10 }, (_, i) => { const o = glow(i % 2 ? '#fff0c4' : '#ff5a3a', .34, .9); g.add(o); return o; });
    for (const k of [-1, 1]) heal(g, r, [k * .64, -6.15, 1.06, 4.30], (x, z) => [k * .16, z], 8, 90, x => 1.0 - .20 * x * x); heal(g, r, [.86, -3.96, .74, .62], (x, z) => [-x, z], 48, 40); r.px = null;
    for (const n of NM) { const o = shadow(.86, 1.36, .85); o.position.y = .034; r.nodes[n].add(o); }
    /* toy traffic that thinks for itself: keep a gap, stop at the line, turn off past the crossing, come round again */
    const LANE = [[-1, [0, 1, 2]], [1, [3, 4]]].map(([k, ids]) => ({ k, cars: ids.map((n, i) => ({ n, s: -1.32 * i, v: 0, a: 0, node: r.nodes['c' + n] })) }));
    const drive = (L, go, dt) => { const C = L.cars; C.forEach((c, i) => { const f = C[(i + C.length - 1) % C.length], ahead = i ? f.s - 1.32 : 99, line = !go && c.s < .06 ? 0 : 99, room = Math.min(ahead, line) - c.s, want = Math.min(1.9, Math.sqrt(Math.max(0, room) * 3.2)), a = clamp((want - c.v) / Math.max(dt, .001), -5, 1.5); c.a += (a - c.a) * Math.min(1, dt * 8); c.v = Math.max(0, c.v + a * dt); c.s += Math.min(c.v * dt, Math.max(0, room)); }); if (C[0].s > 8.2) { const c = C.shift(); c.s = Math.min(-8.1, C[C.length - 1].s - 1.6); C.push(c); }
      for (const c of C) { const S = c.s, u = clamp((S - 1.62) / .864), th = u * Math.PI / 2, out2 = Math.max(0, S - 2.484), o = c.node; o.position.set(L.k * (.62 + .55 * (1 - Math.cos(th)) + out2), .004 * Math.abs(Math.sin(c.s * 26 + c.n)) + .003 * Math.abs(Math.sin(tt * 17 + c.n)), Math.min(-3.1, -4.72 + S) + .55 * Math.sin(th)); o.rotation.set(clamp(-c.a * .022, -.05, .07), L.k * th, 0); o.scale.setScalar(Math.max(.001, ss(-9.2, -7.4, S) * (1 - ss(7.2, 8, S)))); } }; let tt = 0;
    /* lit windows over the towers that can dance */
    const TW = []; for (const s_ of [-1, 1]) [[1.75, .85, 3, -9.6, 1.5], [1.85, .95, 3.9, -11.4, 1.6], [2.85, .9, 4.4, -10.4, 1.2], [3.85, 1, 3.3, -9.8, 1], [4.9, 1, 4.6, -10.8, 1]].forEach(([x, w, h0, z, d], i) => { const h = h0 * (s_ > 0 ? 1 : i % 2 ? .82 : 1.12), nx = Math.max(2, Math.floor(w / .17)), ny = Math.floor(h / .24); for (let a = 0; a < nx; a++) for (let b = 1; b < ny; b++) TW.push([s_ * x - w / 2 + (a + .5) * w / nx, b * .24 + .065, z + d / 2 + .02, i * 5 + a, b / ny]); });
    const win = new THREE.InstancedMesh(new THREE.PlaneGeometry(.088, .132), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), TW.length), WM = new THREE.Matrix4(), WC = new THREE.Color(); win.userData.nomirror = true; win.frustumCulled = false; TW.forEach((w, i) => { win.setMatrixAt(i, WM.makeTranslation(w[0], w[1], w[2])); win.setColorAt(i, WC.setRGB(0, 0, 0)); }); g.add(win); let wf = 0;
    /* the crane has something on its hook: the green lamp the signal is still waiting for */
    const hook = new THREE.Group(), cab = kit([[G.cyl(.012, .012, 1.3, 6), '#9aa4b8', 0, -.65], [G.box(.16, .08, .16), '#ffc22e', 0, 0], [G.tor(.055, .014, 6, 14, 4.4), '#c3cbd9', 0, -1.34, 0, 0, 0, 2.4], [G.cyl(.23, .23, .20, 26), '#15171e', 0, -1.68, 0, Math.PI / 2], [G.tor(.225, .022, 7, 26), '#f5b81f', 0, -1.68, .10], [G.box(.05, .10, .05), '#f5b81f', 0, -1.43]]), lamp = new THREE.Mesh(new THREE.CircleGeometry(.20, 26), new THREE.MeshBasicMaterial({ color: '#5dffa0', toneMapped: false })), lg = glow('#5dffa0', 1.3, .5); lamp.position.set(0, -1.68, .115); lg.position.set(0, -1.68, .2); hook.add(cab, lamp, lg); hook.position.set(1.08, 4.72, -8.5); g.add(hook);
    const plane = glow('#ff6a5a', .22, 1); g.add(plane);
    const out = pose({}), K = taps(), P = new THREE.Vector3();
    const tap = [{ o: spot(g, 1.42, 2.7, -4.3), y: 0, r: .42, f: K.hit('sig', 'chime') }, { o: spot(g, -.05, .35, -5.0), y: 0, r: .75, f: K.hit('horn', 'horn') }, { o: spot(g, 1.08, 3.0, -8.5), y: 0, r: .7, f: K.hit('crane', 'boing') }, { o: spot(g, -2.0, 2.3, -9), y: 0, r: 1.1, f: K.hit('win', 'sparkle') }, { o: spot(g, 2.9, 2.0, -9), y: 0, r: .8, f: K.hit('win', 'sparkle') }, { o: m.g, y: 1.15, r: .40, f: K.hit('me', 'pop') }];
    return { tap, tick(t, dt, s) {
      K.set(t); tt = t; const q = loop(t + 1, D), since = s.since ?? 9, sg = K.age('sig'), ho = K.age('horn'), me = K.age('me'), cr = K.age('crane'), wn = K.age('win'), lit = sg < 9;
      far.forEach((o, i) => { const u = (t * (.05 + .012 * (i % 3)) + i * .23) % 1, k = i % 2 ? 1 - u : u; o.position.set((i % 2 ? .62 : -.62) + (i % 4 < 2 ? .10 : -.10), .17, -8.4 - 4.4 * k); o.material.opacity = .85 * Math.sin(Math.PI * u); });
      // amber blinks while it is out of service. A tap wakes it: green, amber, red, and the cars obey
      const work = bump(q, 14.4, 14.6, 17.2, 17.6), fk = work * (Math.sin(q * 47) * Math.sin(q * 19) > .1 ? 1 : .15), gr = lit ? bump(sg, .25, .35, 5.2, 5.3) : 0, am = lit ? bump(sg, 5.3, 5.4, 6.4, 6.5) : 0, rd = lit ? bump(sg, 6.5, 6.6, 8.6, 9) : 0; L[0](gr); L[1](lit ? am : Math.max(fk, .85 * ss(-.15, .15, Math.sin(t * 3.4)))); L[2](rd); sp.visible = work > .1;
      const go = lit ? (gr > .5 ? 3 : 0) : phase(q); let n = Math.min(4, Math.ceil(dt / .02)) || 1; while (n--) for (let i = 0; i < 2; i++) drive(LANE[i], go & (i + 1), dt / Math.min(4, Math.ceil(dt / .02) || 1));
      if (ho < 2.4) LANE.forEach(l => l.cars.forEach(c => { const x = ho - c.n * .13; c.node.position.y += .11 * Math.max(0, Math.sin(x * 9)) * (x > 0 ? Math.exp(-x * 2.2) : 0); c.node.rotation.z = .07 * boing(x, 18, 3); })); hl.forEach((o, i) => { const x = ho - i * .13; o.material.opacity = x > 0 && x < 1.5 ? (Math.sin(x * 21) > 0 ? 1 : .1) : .62 + .12 * Math.sin(t * 5 + i); });
      spin.forEach((o, i) => { o.material.opacity = Math.max(.08, Math.sin(t * 5 + i * 1.6)) * .95; });
      hook.rotation.z = .05 * Math.sin(t * .9) + .42 * boing(cr, 3.1, .75); hook.rotation.x = .03 * Math.sin(t * .7); hook.position.x = 1.08 + .07 * Math.sin(t * .13); hook.position.y = 4.72 - .55 * bump(cr, 0, .9, 1.7, 2.9); lg.material.opacity = .42 + .15 * Math.sin(t * 2.2) + (cr < 3 ? .45 * Math.abs(Math.sin(cr * 6)) : 0); lg.scale.setScalar(1.2 + (cr < 3 ? .8 * (1 - cr / 3) : 0));
      { const u = loop(t * .035 + .2, 1); plane.position.set(lerp(-9, 9, u), 5.4 + .6 * u, -13); plane.material.opacity = Math.sin(t * 7) > .2 ? 1 : .15; }
      if (wn < 4.4 || wf++ % 5 === 0) { for (let i = 0; i < TW.length; i++) { const w = TW[i]; let v = 0; if (wn < 4.2) { const e = bump(wn, 0, .25, 3.4, 4.2), hgt = .25 + .7 * Math.abs(Math.sin(wn * 5.2 + w[3] * 1.7) * Math.cos(wn * 2.1 + w[3])), R = Math.hypot(w[0], w[1] - 2) - (wn - 1.9) * 4.4; v = e * Math.max(w[4] < hgt && wn < 2.3 ? 1 : 0, wn > 1.7 ? Math.exp(-R * R * 3) : 0); WC.setHSL((w[4] * .22 + w[3] * .02 + wn * .15 + .86) % 1, .85, .55 * v); } else { const k = Math.floor(t * .16 + rnd(i) * 9), on = rnd(i * 3 + k) > .86 ? 1 : 0, f = (t * .16 + rnd(i) * 9) % 1; v = on * ss(0, .06, f) * (1 - ss(.92, 1, f)); WC.setRGB(1 * v, .72 * v, .34 * v); } win.setColorAt(i, WC); } win.instanceColor.needsUpdate = true; }
      // him
      play(out, CUES, q, D); const wa = Math.sin(t * 5.6);
      if (q > 1 && q < 5.3) { const w = bump(q, 1, 1.4, 4.8, 5.2), k = Math.sin(t * 5.2); out[13] += .10 * w * k; out[14] += .07 * w * Math.cos(t * 5.2); out[15] += .13 * w * k; out[17] += .3 * w * k; out[27] += .10 * w * k; }
      if (q > 8 && q < 12.1) { const w = bump(q, 8, 8.4, 11.6, 12); out[15] -= .10 * w * Math.max(0, wa); out[18] -= .9 * w * Math.max(0, wa); out[14] += .05 * w * wa; out[28] += .05 * w * wa; out[33] += .012 * w * Math.max(0, wa); }
      if (work) { const h = Math.max(0, Math.sin(q * 9)); out[2] -= .07 * work * h; out[0] -= .02 * work * h; P.set(1.42, 1.75, -4.3).add(g.position); aim(m, out, P, work * .8); } if (q > 17.8 && q < 19.8) out[28] += .05 * Math.sin((q - 17.8) * 5);
      if (since < 5 && me > 9 && !lit) { const w = over(out, hat1, since - .3, .5, 1.5, .7); out[26] += .10 * w * Math.max(0, Math.sin(since * 4.4 - 2)); }
      if (me < 5) { const w = over(out, hat1, me, .4, 1.0, .5); out[26] += .16 * w; over(out, shrug, me - 1.8, .5, 1.6, .7); }
      if (lit) { over(out, yes, sg - .15, .35, 1.6, .5); const w = over(out, comeA, sg - 2.4, .5, 2.3, .4); out[13] += .10 * w * wa; out[15] += .12 * w * wa; over(out, halt, sg - 5.4, .4, 2.0, .6); out[33] -= .0; }
      if (ho < 2.6) over(out, ears, ho - .1, .22, 1.2, .5); if (cr < 3) { P.set(1.08, 3.2, -8.5).add(g.position); }
      const jump = lit && sg > .3 && sg < 1.9 ? Math.abs(Math.sin((sg - .3) * 5.9)) * .07 : 0; m.g.position.y = jump; body(m, out, t, { cam: s.cam }); hat.position.y = .062 + (lit ? .6 * jump : 0) + (me < 1.6 ? .035 * bump(me, .5, .7, 1.1, 1.4) : 0); hat.rotation.x = -.16 + (me < 1.8 ? .30 * bump(me, .5, .75, 1.1, 1.5) : 0);
      sp.tick(t); dust.tick(t);
    } };
  }
};
