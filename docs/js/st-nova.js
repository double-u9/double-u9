import { THREE, room, cast, motes, glow, sign, font, rr, lerp, ss, loop, clamp, ease } from './core.js';
import { phone, card, put } from './props.js';
import { reach, hand, stand, alive, rot, hold, inHand, mx3 } from './rig.js';
const D = 13, RED = '#d61f3a';
const bagArt = (x, X, Y, k) => { x.fillStyle = RED; rr(x, X - .24 * k, Y, .48 * k, .32 * k, .05 * k); x.fill(); x.strokeStyle = RED; x.lineWidth = .028 * k; x.beginPath(); x.arc(X, Y + .01 * k, .13 * k, Math.PI, 0); x.stroke(); x.fillStyle = '#f3c25a'; rr(x, X - .035 * k, Y + .13 * k, .07 * k, .05 * k, .012 * k); x.fill(); };
export const nova = {
  id: 'nova', name: 'Nova', short: 'Nova',
  light: { sky: '#fff2f4', ground: '#d57f97', hemi: 1.6, key: '#fff4ea', kp: 2.4, kd: [2.5, 5, 4], back: '#ffc3d4', bp: 2.2, bd: [-1, 3, -6], rim: '#ffe6ee', gloss: .5 },
  shots: [{ l: [0, 1.70, -.45, 0, 1.95, -5.4, 54], p: [0, 1.72, .15, 0, 1.90, -5.2, 66] }, { l: [0.95, 1.52, -2.35, -0.95, 1.3, -4.5, 48], p: [0.7, 1.5, -2.5, -0.45, 1.22, -4.4, 56] }],
  async build({ g, floorMat }) {
    const [r, C] = await Promise.all([room('nova', floorMat), cast('c_nova')]); g.add(r.g);
    const m = C.mina(); g.add(m.g); put(m.g, -.50, 0, -4.40, 0, .95);
    const ph = phone((x, w, h, f = 0) => { x.fillStyle = f ? '#fff' : '#ffd9e2'; x.fillRect(0, 0, w, h); if (!f) { bagArt(x, w / 2, .085, .13); x.strokeStyle = '#fff'; x.lineWidth = .003; rr(x, .012, .05, w - .024, .085, .008); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, h - .022, .010, 0, 7); x.fill(); } }, '#7c1f43'); inHand(m, 'R', ph, .012, .062, 0, .006, 1.35);
    const name = sign(2.5, .66, 300, (x, w, h) => { x.fillStyle = '#7c1f43'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd9e2'; x.beginPath(); x.arc(.34, h / 2, .215, 0, 7); x.fill(); x.fillStyle = '#7c1f43'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(800, .31); x.fillText('5', .34, h / 2 + .018); x.textAlign = 'left'; x.fillStyle = '#fff3e6'; x.font = font(800, .42); x.fillText('Nova', .68, h / 2 + .012); x.font = font(600, .135); x.fillStyle = '#ffb9ca'; x.fillText('Search by', 1.62, h * .36); x.fillText('word or photo', 1.62, h * .64); }); g.add(put(name, 0, 3.80, -5.125));
    const word = card(.96, .30, (x, w, h, n = 7, c = 0) => { x.textAlign = 'left'; x.textBaseline = 'middle'; x.strokeStyle = '#d3547a'; x.lineWidth = .016; x.beginPath(); x.arc(.13, .14, .038, 0, 7); x.moveTo(.158, .168); x.lineTo(.185, .195); x.stroke(); x.fillStyle = '#4a1029'; x.font = font(800, .13); const s = 'red bag'.slice(0, n); x.fillText(s, .24, h / 2 + .006); if (c) { x.fillStyle = '#d3547a'; x.fillRect(.25 + x.measureText(s).width, .085, .012, .13); } }, 400, '#fff8f4', '#e0708f'); g.add(word);
    const pic = card(.44, .44, (x, w, h) => { x.fillStyle = '#ffd9e2'; rr(x, .045, .045, w - .09, h - .09, .04); x.fill(); bagArt(x, w / 2, .17, .56); }, 460, '#fff8f4', '#e0708f'); g.add(pic);
    const spots = [[-1.02, 1.80], [1.02, 1.80], [0, 2.82]].map(([x, y], i) => {
      const s = new THREE.Shape(), w = .43, h = .90, R = w; s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h - R); s.absarc(0, h - R, R, 0, Math.PI); s.lineTo(-w, 0); const k = w - .035, q = new THREE.Path(); q.moveTo(-k, .035); q.lineTo(k, .035); q.lineTo(k, h - R); q.absarc(0, h - R, k, 0, Math.PI); q.lineTo(-k, .035); s.holes.push(q);
      const o = new THREE.Group(), fr = new THREE.Mesh(new THREE.ShapeGeometry(s, 24), new THREE.MeshBasicMaterial({ color: '#fff1b0', toneMapped: false })), gl = glow('#ffb1c4', 1.9, .5); gl.position.y = .42; const b = sign(.27, .27, 460, (c, W) => { c.fillStyle = i ? '#7c1f43' : '#ffbe3d'; c.beginPath(); c.arc(W / 2, W / 2, W / 2 - .006, 0, 7); c.fill(); c.fillStyle = i ? '#fff' : '#4a1029'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font(800, .18); c.fillText(i + 1, W / 2, W / 2 + .012); }, { alpha: true }); b.position.set(-.34, .84, .05); o.add(gl, fr, b); o.position.set(x, y - .01, -7.29); g.add(o); return o; });
    const fl = glow('#ffffff', 2.2, 0); g.add(fl); const dust = motes(60, [[-4, .4, -7], [4, 4.6, -1.4]], '#fff3d8', .034, [.02, .05, 0], .6); g.add(dust); let last = '', lp = -1; const P = new THREE.Vector3();
    return { tick(t, dt, s) {
      const q = loop(t + 1, D), W = s.asp >= 1, aim = ss(.2, .8, q) * (1 - ss(2.6, 3.4, q)), shot = Math.exp(-Math.max(0, q - 1.7) * 7) * (q > 1.7 ? 1 : 0), mix = ease(clamp((q - 4.5) / .9)), res = ss(5.4, 5.8, q), out = 1 - ss(11.8, 12.4, q), joy = ss(6, 6.6, q) * (1 - ss(11, 11.8, q));
      r.nodes.bag.rotation.y = -.35 + .5 * Math.sin(t * .5);
      { const c = m; stand(c, .09, .06, -.02, .015 + .008 * Math.sin(t * 1.5)); alive(c, t); c.b.hips.rotation.set(0, 0, .03 * Math.sin(t * .7)); rot(c.b.spine, .04 * aim, -.2 * joy, 0); rot(c.b.head, lerp(-.02, .12, aim) - .22 * joy, lerp(.05, .1, aim) - .15 * joy, .07 * Math.sin(t * .8)); hold(c, 'R', mx3([-.12, 1.09, .30], [-.02, 1.36, .40], aim), mx3([.28, .82, .50], [.25, 1, .02], aim), mx3([.05, .5, -.86], [0, .02, -1], aim), [-.8, -1, 0]);   hold(c, 'L', mx3([.225, .665, .10], [.12, 1.33 + .03 * joy * Math.sin(t * 8), .25], joy), mx3([.05, -1, .15], [-.2, 1, .1], joy), mx3([-1, 0, -.1], [-.6, 0, -.8], joy), [1, -.4, -.3]); c.b.mouth.scale.set(1 + .25 * joy, 1 + 1.1 * joy, 1); c.b.brow.position.y = c.rest.brow.y + .010 * joy; }
      const f = shot > .3 ? 1 : 0; if (f !== lp) { lp = f; ph.screen.redraw(f); } ph.getWorldPosition(P).sub(g.position); fl.position.copy(P); fl.material.opacity = shot;
      // the two halves of the question meet, then light the shelf
      const n = Math.floor(clamp((q - 2.6) / 1.1) * 7), cur = Math.floor(t * 2.5) % 2, wv = ss(2.3, 2.7, q) * (1 - ss(5.3, 5.6, q)), pv = ss(1.8, 2.3, q) * (1 - ss(5.3, 5.6, q)), pk = ease(clamp((q - 1.8) / .9)), y0 = W ? 2.02 : 2.10, dx = W ? 1 : .82;
      word.visible = wv > .01 && !(s.shot && !W); word.position.set(lerp(-.62 * dx, -.20, mix), y0 + .012 * Math.sin(t * 1.7), -4.2); word.scale.setScalar(Math.max(.001, wv * (W ? .95 : .80))); if (word.visible && last !== n + '' + cur) { last = n + '' + cur; word.redraw(n, cur); }
      pic.visible = pv > .01 && !s.shot; pic.position.set(lerp(lerp(P.x, .55 * dx, pk), .32, mix), lerp(P.y, y0, pk) + .012 * Math.sin(t * 1.5 + 1), lerp(P.z, -4.22, pk)); pic.rotation.z = lerp(.5, -.06, pk); pic.scale.setScalar(Math.max(.001, pv * lerp(.3, W ? .95 : .80, pk)));
      spots.forEach((o, i) => { const k = ss(5.6 + i * .5, 6 + i * .5, q) * out; o.visible = k > .01; o.scale.setScalar(Math.max(.001, k + .15 * Math.sin(k * Math.PI))); o.children[0].material.opacity = .45 + .15 * Math.sin(t * 3 + i); o.children[2].rotation.z = .08 * Math.sin(t * 2 + i); });
      dust.tick(t);
    } };
  }
};
