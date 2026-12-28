import { THREE, room, cast, motes, beam, sign, font, rr, lerp, ss, loop, clamp } from './core.js';
import { card, kit, G, put } from './props.js';
import { reach, hand, sit, alive, rot } from './rig.js';
const D = 14;
export const law = {
  id: 'legal', name: 'Legal Advisor', short: 'Legal',
  light: { sky: '#ffe2b0', ground: '#6b3416', hemi: 1.35, key: '#ffe3b4', kp: 2.6, kd: [-2, 5, 4], back: '#ffb45e', bp: 3.4, bd: [0, 3.5, -6], rim: '#ffd08a', gloss: .45 },
  shots: [{ l: [0, 1.75, -.7, 0, 1.92, -5.2, 54], p: [-.10, 1.75, .25, -.22, 1.66, -5.2, 66] }],
  async build({ g, floorMat }) {
    const [r, C] = await Promise.all([room('law', floorMat), cast('c_law')]); g.add(r.g);
    const o = C.owl(), p = C.reader(); g.add(o.g, p.g); put(o.g, .02, 1.44, -5.70); put(p.g, -1.38, 0, -4.78, 0, .30);
    const name = sign(2.6, .82, 300, (x, w, h) => { x.fillStyle = '#0d3b2a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e0a83e'; x.beginPath(); x.arc(.34, h / 2, .215, 0, 7); x.fill(); x.fillStyle = '#0d3b2a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(800, .31); x.fillText('4', .34, h / 2 + .018); x.textAlign = 'left'; x.fillStyle = '#fff1d2'; x.font = font(800, .285); x.fillText('Legal Advisor', .66, h * .37); x.fillStyle = '#e0a83e'; x.font = '600 .175px Alexandria'; x.fillText('المستشار القانوني', .67, h * .745); }); g.add(put(name, 0, 3.41, -4.925));
    /* a book that flies off the shelf, opens, and shows where the answer lives */
    const pg = (s) => { const m = kit([[G.box(.30, .035, .42), '#f6ead0', s * .155, .02, 0], [G.box(.32, .012, .45), '#7a1f2c', s * .16, -.004, 0]]); return m; }; const bk = new THREE.Group(), L = pg(-1), Rr = pg(1); bk.add(L, Rr); g.add(bk);
    const T = ['Civil Code', 'Labour Law', 'Personal Status']; const cite = card(1.10, .56, (x, w, h, i = 0) => { x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#8a4d28'; x.font = font(600, .066); x.fillText('Answer found in', .08, .10); x.fillStyle = '#2a1408'; x.font = font(800, .125); x.fillText(T[i], .08, .21); const b = ['Book', 'Article', 'Page']; b.forEach((s, k) => { const X = .08 + k * .322; rr(x, X, .325, .30, .155, .035); x.fillStyle = '#124a35'; x.fill(); x.textAlign = 'center'; x.fillStyle = '#ffe9b8'; x.font = font(800, .075); x.fillText(s, X + .15, .406); }); }, 420, '#fff3d6', '#e0a83e'); g.add(cite);
    const say = card(.98, .30, (x, w, h) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2a1408'; x.direction = 'rtl'; x.font = '800 .105px Alexandria'; x.fillText('شنو حقي بالعقد؟', w / 2, h / 2 + .005); x.direction = 'ltr'; }, 360, '#fff6e2', '#ffb347'); g.add(say);
    const bm = beam('#ffdc9a', .06, .75, 3.8, .22); bm.position.set(0, 5.2, -5.0); bm.rotation.x = .16; bm.userData.nomirror = true; const bh = beam('#fff0c0', .42, .05, .9, .4); bh.rotation.x = Math.PI; g.add(bm, bh); bh.userData.nomirror = true;
    const dust = motes(120, [[-3.5, .4, -7.6], [3.5, 4.6, -1.2]], '#ffdf9c', .030, [.03, .035, .02], .65); g.add(dust); let shownI = -1;
    return { tick(t, dt, s) {
      const q = loop(t + 1, D), i = Math.floor((t + 1) / D) % 3, wide = s.asp >= 1, askT = ss(.6, 1, q) * (1 - ss(4.2, 4.6, q)), fly = ss(3.2, 5.2, q), open = ss(5.0, 5.9, q), gone = ss(12.2, 13.4, q), talk = ss(5.8, 6.2, q) * (1 - ss(9.5, 10, q));
      if (i !== shownI) { shownI = i; cite.redraw(i); }
      { const c = p, up = ss(.5, 1, q) * (1 - ss(3, 3.6, q)), jo = ss(6.5, 7, q) * (1 - ss(11.5, 12.5, q)); alive(c, t); sit(c, .47, .10, .34); rot(c.b.spine, .10 - .05 * jo, 0, 0); rot(c.b.head, .26 * (1 - up) * (1 - jo) - .06, lerp(.05, .28, Math.max(up, jo)), .05 * Math.sin(t * .7)); const m = up * Math.abs(Math.sin(t * 9)); c.b.mouth.scale.set(1 + .1 * jo, 1 + 2 * m + .8 * jo, 1); reach(c, 'R', lerp(-.12, -.36, up), lerp(.80, 1.50, up), lerp(.46, .10, up), -1, -.6, 0); hand(c, 'R', lerp(-1.3, -.2, up), 0, lerp(.5, -2.7, up)); reach(c, 'L', .16, .80, .48, 1, -.6, 0); hand(c, 'L', -1.3, 0, -.5); }
      { const c = o; alive(c, t, 1.5); const look = lerp(-.42, .30, ss(3.0, 3.8, q) * (1 - gone)); rot(c.b.head, .04 + .06 * talk * Math.sin(t * 6), look, .22 * Math.sin(t * .5) * (1 - talk) + .10); rot(c.b.spine, .02 * Math.sin(t * 1.3), look * .15, 0); const f = ss(3.0, 3.4, q) * (1 - ss(4.8, 5.4, q)), fl = Math.sin(t * 16) * .3 * f; rot(c.b.Lsh, 0, -.5 * f, 1.25 * f + fl + .05); rot(c.b.Rsh, 0, .5 * f, -1.25 * f - fl - .05); rot(c.b.Rel, -.9 * talk, 0, 0); rot(c.b.Lel, 0, 0, .4 * f); c.b.mouth.scale.y = 1 + .30 * talk * Math.abs(Math.sin(t * 11)); c.b.brow.position.y = c.rest.brow.y + .014 * f + .008 * talk; c.b.hips.position.y = c.rest.hips.y + .035 * f; }
      const e = fly * (1 - gone), X = wide ? 1.32 : .62, Y = wide ? 1.72 : 1.42; bk.visible = e > .002; bk.position.set(lerp(3.0, X, e), lerp(3.6, Y, e) + Math.sin(e * Math.PI) * .5 + .02 * Math.sin(t * 1.7), lerp(-7.6, -4.35, e)); bk.rotation.set(lerp(0, .75, e), (1 - e) * 7, (1 - e) * 2); bk.scale.setScalar(wide ? 1 : .72); const f2 = open * (1 - gone); L.rotation.z = lerp(1.5, .10, f2) * -1 + 0; Rr.rotation.z = lerp(1.5, .10, f2);
      cite.visible = f2 > .01; cite.position.set(X, Y + .56 + .015 * Math.sin(t * 1.4), -4.40); cite.scale.setScalar(Math.max(.001, f2 * (wide ? 1.0 : .80))); bh.position.set(X, Y, -4.38); bh.material.uniforms.o.value = .5 * f2;
      say.visible = askT > .01; say.position.set(wide ? -1.30 : -.60, 1.90 + .012 * Math.sin(t * 1.6), -4.45); say.scale.setScalar(Math.max(.001, askT * .95));
      const sc = .16 * Math.sin(t * .9) * (1 - .6 * talk); r.nodes.beam.rotation.z = sc; r.nodes.pl.position.set(-.80 - .30 * Math.cos(sc), 1.75 - .30 * Math.sin(sc), -5.6); r.nodes.pr.position.set(-.80 + .30 * Math.cos(sc), 1.75 + .30 * Math.sin(sc), -5.6);
      dust.tick(t);
    } };
  }
};
