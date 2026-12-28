import { THREE, room, cast, motes, glow, sign, font, lerp, ss, loop, clamp, ease } from './core.js';
import { kit, G, put } from './props.js';
import { reach, hand, stand, alive, rot, hold, inHand, mx3 } from './rig.js';
const D = 16;
export const sig = {
  id: 'signal', name: 'Smart Traffic Signal', short: 'Signal',
  light: { sky: '#ffd6a0', ground: '#2c3a6a', hemi: 1.3, key: '#ffe2b8', kp: 2.8, kd: [-2.5, 5, 4], back: '#ffb060', bp: 4, bd: [2, 3, -6], rim: '#ffd48a', gloss: .5 },
  shots: [{ l: [0, 1.75, -.45, 0, 1.75, -5.2, 54], p: [.20, 1.78, .25, .30, 1.84, -5.2, 68] }, { l: [2.15, 1.6, -1.95, 0.38, 1.42, -4.1, 48], p: [1.75, 1.6, -2.0, 0.86, 1.3, -4.1, 56] }],
  async build({ g, floorMat }) {
    const [r, C] = await Promise.all([room('sig', floorMat), cast('c_sig')]); g.add(r.g);
    const m = C.hadi(); g.add(m.g); put(m.g, .86, 0, -4.02, 0, .38);
    const hat = kit([[G.sph(.176, 20, 12), '#f5b81f', 0, .165, -.005, 0, 0, 0, 1, .80, 1.08], [G.cyl(.200, .205, .016, 24), '#f5b81f', 0, .118, .018, 0, 0, 0, 1, 1, 1.12], [G.box(.05, .022, .19), '#ffd45e', 0, .298, -.01], [G.cyl(.040, .044, .03, 14), '#2a2e38', 0, .185, .180, Math.PI / 2], [G.cyl(.030, .030, .034, 14), '#fff6d0', 0, .185, .183, Math.PI / 2]]); hat.position.set(0, .062, -.012); hat.rotation.x = -.16; m.b.head.add(hat);
    const span = kit([[G.box(.035, .30, .016), '#c3cbd9', 0, .06, 0], [G.tor(.035, .015, 6, 14, 4.6), '#c3cbd9', 0, .235, 0, 0, 0, 2.4]]); inHand(m, 'L', span, .012, .050);
    const name = sign(2.7, .80, 300, (x, w, h) => { x.fillStyle = '#12141b'; x.fillRect(0, 0, w, h); x.fillStyle = '#f5b81f'; x.beginPath(); x.arc(.34, .34, .215, 0, 7); x.fill(); x.fillStyle = '#12141b'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(800, .31); x.fillText('9', .34, .358); x.textAlign = 'left'; x.fillStyle = '#fff4dc'; x.font = font(800, .235); x.fillText('Smart Traffic Signal', .65, .265); x.font = font(800, .165); x.fillStyle = '#ffb52e'; x.fillText('Coming soon', .655, .50); }); g.add(put(name, 0, 3.68, -5.03));
    /* only the amber lamp blinks, the way a real signal does while it is out of service */
    const L = [['#5dffa0', 0], ['#ffb52e', 1], ['#ff4b3a', 2]].map(([c, j]) => { const o = new THREE.Mesh(new THREE.CircleGeometry(.145, 26), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, toneMapped: false })), h = glow(c, 1.1, 0); o.position.set(1.42, 2.32 + j * .38, -4.27); h.position.set(1.42, 2.32 + j * .38, -4.12); g.add(o, h); return (v) => { o.material.opacity = v; h.material.opacity = v * .8; }; });
    const sp = motes(40, [[1.55, 1.3, -4.3], [1.85, 1.9, -4.1]], '#ffe2a0', .04, [.1, -.9, .2], 1); g.add(sp);
    const hl = ['c0', 'c3'].flatMap(n => [-1, 1].map(s => { const o = glow('#fff0c0', .55, .9); r.nodes[n].add(o); o.position.set(s * .17, .205, n === 'c0' ? .52 : .52); return o; }));
    const spin = [[-2.75, -3.35, 16], [2.85, -3.45, -16]].flatMap(([x, z, ry]) => [-1, 1].map(k => { const a = ry * Math.PI / 180, o = glow('#ffab2e', .95, .8); o.position.set(x + k * .62 * Math.cos(a), 1.12, z - k * .62 * Math.sin(a) + .05); g.add(o); return o; }));
    const dust = motes(80, [[-4, .3, -7], [4, 4.6, -1]], '#ffdca0', .032, [.05, .02, .02], .5); g.add(dust); const Z0 = {}; for (const n of ['c0', 'c1', 'c2', 'c3', 'c4']) Z0[n] = r.nodes[n].position.z;
    /* evening traffic far down the avenue */
    const far = Array.from({ length: 10 }, (_, i) => { const o = glow(i % 2 ? '#fff0c4' : '#ff5a3a', .34, .9); g.add(o); return o; });
    return { tick(t, dt, s) {
      far.forEach((o, i) => { const u = (t * (.05 + .012 * (i % 3)) + i * .23) % 1, k = i % 2 ? 1 - u : u; o.position.set((i % 2 ? .62 : -.62) + (i % 4 < 2 ? .10 : -.10), .17, -8.4 - 4.4 * k); o.material.opacity = .85 * Math.sin(Math.PI * u); });
      const q = loop(t + 1, D), hit = ss(1, 1.5, q) * (1 - ss(6.6, 7.2, q)), wv = ss(9.2, 9.8, q) * (1 - ss(13, 13.8, q));
      const fk = q > 6.8 && q < 8.6 ? (Math.sin(q * 47) * Math.sin(q * 19) > .1 ? 1 : .15) * (1 - ss(8.1, 8.6, q)) : 0; L[0](0); L[1](Math.max(fk, .85 * ss(-.15, .15, Math.sin(t * 3.4)))); L[2](0); sp.visible = q > 6.8 && q < 8.6;
      // impatient queue: small creeps and a bounce on the springs
      ['c0', 'c1', 'c2', 'c3', 'c4'].forEach((n, i) => { const c = r.nodes[n], u = ss(9 + i * .35, 9.8 + i * .35, q) * (1 - ss(14.4, 15.4, q)), b = Math.exp(-Math.abs(q - 9.9 - i * .35) * 5); c.position.z = Z0[n] + .16 * u; c.position.y = .004 * Math.abs(Math.sin(t * 21 + i)); c.rotation.x = .035 * b; }); hl.forEach((o, i) => o.material.opacity = .65 + .2 * Math.sin(t * 5 + i));
      spin.forEach((o, i) => { o.material.opacity = Math.max(.08, Math.sin(t * 5 + i * 1.6)) * .95; });
      { const c = m, w = Math.sin(t * 5.2) * hit; stand(c, .11, .06, -.05, .015 + .007 * Math.sin(t * 1.5)); alive(c, t); rot(c.b.spine, .03 * hit, .30 * hit - .12 * wv, 0); rot(c.b.head, lerp(.05, -.10, hit) - .05 * wv, lerp(-.1, .42, hit) - .25 * wv, .05 * Math.sin(t * .8) + .1 * wv); hold(c, 'L', mx3([.26, .74, .12], [.50, 1.42 + .03 * w, .24], hit), mx3([.0, -.75, .65], [.45, .25, .85], hit), mx3([-1, 0, 0], [-.85, .1, .45], hit), [1, -.6, -.2]);  const wa = Math.sin(t * 8) * .10 * wv; hold(c, 'R', mx3([-.245, .715, .06], [-.42 - wa, 1.70, .14], wv), mx3([-.05, -1, .12], [-.08 - wa * 3, 1, .05], wv), mx3([1, 0, -.1], [.1, 0, 1], wv), [-1, -.5, -.1]); c.b.mouth.scale.set(1 + .25 * wv, 1 + 1.7 * wv, 1); c.b.brow.position.y = c.rest.brow.y + .010 * wv; }
      sp.tick(t); dust.tick(t);
    } };
  }
};
