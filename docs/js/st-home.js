import { THREE, room, cast, motes, sign, font, rr, lerp, ss, loop } from './core.js';
import { kit, G, put } from './props.js';
import { reach, hand, sit, stand, alive, rot, hold, inHand, mx3 } from './rig.js';
const D = 12;
const icon = (x, k, X, Y, c) => { // plain signs of our own: envelope, person card, branch
  x.strokeStyle = c; x.fillStyle = c; x.lineWidth = .010; x.lineJoin = x.lineCap = 'round'; x.beginPath();
  if (k === 0) { x.roundRect(X - .036, Y - .025, .072, .050, .008); x.moveTo(X - .034, Y - .020); x.lineTo(X, Y + .006); x.lineTo(X + .034, Y - .020); x.stroke(); }
  if (k === 1) { x.arc(X, Y - .014, .015, 0, 7); x.moveTo(X + .030, Y + .030); x.arc(X, Y + .030, .030, 0, Math.PI, true); x.stroke(); }
  if (k === 2) { for (const [a, b] of [[-.022, -.024], [-.022, .024], [.024, -.012]]) { x.moveTo(X + a + .009, Y + b); x.arc(X + a, Y + b, .009, 0, 7); } x.moveTo(X - .022, Y - .014); x.lineTo(X - .022, Y + .014); x.moveTo(X + .024, Y - .002); x.quadraticCurveTo(X + .022, Y + .012, X - .014, Y + .020); x.stroke(); }
};
export const home = {
  id: 'home', name: 'Mohammed Firas', short: 'Start',
  light: { sky: '#fff0d2', ground: '#8a6a3c', hemi: 1.6, key: '#ffd79a', kp: 2.2, kd: [2, 5, 4], back: '#8fb4ff', bp: 1, bd: [-3, 4, -5], rim: '#ffd9a0', gloss: .38 },
  shots: [{ l: [0, 1.7, -.1, 0, 2.05, -6, 55], p: [0, 1.62, .1, 0, 1.95, -6, 70] }, { l: [-0.05, 1.42, -2.35, -0.92, 1.22, -5.1, 48], p: [-0.1, 1.45, -1.55, -0.52, 1.12, -5.1, 66] }],
  async build({ g, floorMat }) {
    const [r, C] = await Promise.all([room('home', floorMat), cast('c_home')]); g.add(r.g);
    const a = C.dev(), b = C.rider(); g.add(a.g, b.g); put(a.g, -.95, 0, -4.86, 0, .16); put(b.g, .28, 0, -5.35, 0, .10);
    /* laptop on his knees */
    const lap = new THREE.Group(); lap.add(kit([[G.slab(.32, .22, .014, .015), '#c9ced8', 0, 0, 0, -Math.PI / 2], [G.box(.27, .004, .10), '#2a2f3d', 0, .010, -.03], [G.slab(.32, .21, .010, .015), '#c9ced8', 0, .100, .128, .22], [G.cyl(.022, .022, .004, 18), '#f0a92a', 0, .108, .141, Math.PI / 2 + .22]]));
    const code = sign(.29, .18, 900, (x, w, h, n = 0) => { x.fillStyle = '#0b1430'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { x.fillStyle = ['#f2b33d', '#8fb4ff', '#5fd0b6', '#fff3d8'][(i + n) % 4]; x.fillRect(.02 + .02 * ((i * 3 + n) % 3), .018 + i * .018, .05 + .12 * Math.abs(Math.sin(i * 2.3 + n)), .007); } }); code.position.set(0, .100, .121); code.rotation.set(.22, Math.PI, 0, 'YXZ'); lap.add(code); g.add(lap);
    /* her case, stickers of the line on it */
    const cs = kit([[G.slab(.34, .50, .20, .05), '#c04a22', 0, .33, -.10], [G.box(.345, .03, .205), '#f0a92a', 0, .47, 0], [G.box(.345, .03, .205), '#f0a92a', 0, .20, 0], [G.cyl(.007, .007, .40, 8), '#c9ced8', -.08, .76, -.05], [G.cyl(.007, .007, .40, 8), '#c9ced8', .08, .76, -.05], [G.cyl(.014, .014, .20, 10), '#1b1f2e', 0, .96, -.05, 0, 0, Math.PI / 2], ...[-.12, .12].map(x => [G.cyl(.035, .035, .03, 14), '#1b1f2e', x, .035, 0, 0, 0, Math.PI / 2])]); g.add(put(cs, .74, 0, -5.38, 0, -.25));
    /* the machine that puts you in touch */
    const L = ['Email', 'LinkedIn', 'GitHub'];
    const scr = sign(.68, .66, 620, (x, w, h, on = 0) => { x.fillStyle = '#0b1634'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffcf6e'; x.font = font(800, .066); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('Get in touch', .05, .07); L.forEach((s, i) => { const y = .15 + i * .165, k = i === on; rr(x, .04, y, w - .08, .14, .03); x.fillStyle = k ? '#f2b33d' : '#1c2f66'; x.fill(); const c = k ? '#0b1634' : '#fff3d8'; icon(x, i, .115, y + .072, c); x.fillStyle = c; x.font = font(800, .074); x.fillText(s, .19, y + .074); }); });
    g.add(put(scr, 1.2, .92, -4.728));
    const m = motes(60, [[-4, .2, -7], [4, 5, -1]], '#ffd596', .035, [.02, .05, 0], .5); g.add(m); let la = -1, lc = -1;
    return { tick(t, dt) {
      const q = loop(t + 1, D), wv = ss(1.2, 1.9, q) * (1 - ss(4.6, 5.4, q)), look = ss(6.0, 6.6, q) * (1 - ss(8.6, 9.4, q));
      { const c = a; alive(c, t); sit(c, .47, .10, .36); rot(c.b.spine, .10, 0, 0); put(lap, 0, 0, 0); lap.position.set(0, .625, .31).applyAxisAngle(new THREE.Vector3(0, 1, 0), .16).add(a.g.position); lap.rotation.y = .16; const y = i => .012 * Math.abs(Math.sin(t * 8 + i)) * (1 - look); hold(c, 'R', [-.072, .712 + y(0), .305], [.12, -.10, 1], [0, -1, -.1], [-1, -.7, 0]); if (look > .01) { const wa = Math.sin(t * 9) * .06 * look; hold(c, 'L', mx3([.072, .712, .305], [.36 + wa, 1.45, .18], look), mx3([-.12, -.10, 1], [wa * 3, 1, .1], look), mx3([0, -1, -.1], [-.1, 0, 1], look), [1, -.7, 0]); } else { hold(c, 'L', [.072, .712 + y(1.6), .305], [-.12, -.10, 1], [0, -1, -.1], [1, -.7, 0]); } rot(c.b.head, lerp(.30, -.08, look), .04 * Math.sin(t * .7) + .1 * look, .04 * Math.sin(t * .5)); c.b.mouth.scale.set(1 + .3 * look, 1 + 1.2 * look, 1); c.b.brow.position.y = c.rest.brow.y + .008 * look; }
      { const c = b, wa = Math.sin(t * 8.5) * .10 * wv; stand(c, .09, .05, -.04, .012 + .006 * Math.sin(t * 1.6)); alive(c, t); rot(c.b.spine, 0, .04, .03 * Math.sin(t * .8)); hold(c, 'L', [.405, .925, .045], [.05, -.35, .95], [0, -1, -.35], [.45, -1, -.9], .008); hold(c, 'R', mx3([-.235, .715, .045], [-.37 - wa, 1.70, .16], wv), mx3([-.05, -1, .12], [-.08 - wa * 3, 1, .05], wv), mx3([1, 0, -.1], [.1, 0, 1], wv), [-1, -.5, -.1]); rot(c.b.head, -.04, .25 * look * -1 + .05 * Math.sin(t * .6), .06 * wv); c.b.mouth.scale.set(1 + .3 * wv, 1 + 1.4 * wv, 1); c.b.brow.position.y = c.rest.brow.y + .010 * wv; }
      const n = Math.floor(t / 1.6) % 3; if (n !== la) { la = n; scr.redraw(n); } const k = Math.floor(t * 2); if (k !== lc) { lc = k; code.redraw(k); }
      m.tick(t);
    } };
  }
};
