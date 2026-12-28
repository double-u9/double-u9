// The people already on the train. They sway when it pulls away, glance at each stop, and one of them waves.
import { THREE, cast, sign, font, lerp, ss, clamp, loop } from './core.js';
import { kit, G, phone, put } from './props.js';
import { hero, ACTS } from './hero.js';
import { reach, hand, sit, stand, alive, rot, hold, inHand, mx3 } from './rig.js';
const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), F = new THREE.Frustum(), S = new THREE.Sphere(undefined, .75);
export async function riders(scene) {
  const C = await cast('c_car'), g = new THREE.Group(), P = {}; for (const k in C) { P[k] = C[k](); P[k].g.userData.nomirror = true; g.add(P[k].g); }
  const { pa, stu, nod, kid, me } = P, play = hero(me);
  put(stu.g, -1.35, 0, .37, 0, .10); put(pa.g, -1.90, 0, .37, 0, .04); put(kid.g, 1.89, .10, .37, 0, -.12, 0, .74); put(nod.g, 2.43, 0, .37, 0, -.06);
  put(me.g, .88, 0, .92, 0, -.60);
  /* the paper, a phone, a toy train */
  const news = new THREE.Group(), side = s => { const m = sign(.27, .37, 700, (x, w, h) => { x.fillStyle = '#efe7d3'; x.fillRect(0, 0, w, h); x.fillStyle = '#23201b'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    if (s > 0) { x.font = font(800, .038); x.fillText('Line UU9 Post', .018, .046); x.fillRect(.018, .056, w - .036, .002); x.font = font(800, .025); x.fillText('Bear seen on', .018, .088); x.fillText('platform one', .018, .114); x.fillStyle = '#c4532f'; x.fillRect(.018, .126, .234, .095); x.fillStyle = '#f0b24a'; x.beginPath(); x.arc(.135, .180, .03, 0, 7); x.fill(); } else { x.font = font(800, .025); x.fillText('Ten stops, one line', .018, .04); x.fillStyle = '#2f6f78'; x.fillRect(.145, .055, .107, .08); }
    x.fillStyle = 'rgba(35,32,27,.55)'; for (let c = 0; c < 2; c++) for (let i = 0; i < 11; i++) { const y = (s > 0 ? .235 : .15) + i * .0115; if (y < h - .012) x.fillRect(.018 + c * .122, y, i % 5 === 4 ? .07 : .108, .0035); } }, { two: true }); m.position.x = s * .134; const p = new THREE.Group(); p.add(m); p.rotation.y = s * -.20; return p; }; news.add(side(1), side(-1)); g.add(news);
  const ph = phone((x, w, h) => { x.fillStyle = '#0f1c3f'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2b33d'; x.fillRect(0, 0, w, .03); for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#2d4a8f' : '#e8a2a0'; x.beginPath(); x.roundRect(i % 2 ? .008 : .026, .04 + i * .026, .052, .019, .006); x.fill(); } }, '#f4e9da'); g.add(ph);
  const toy = kit([[G.slab(.13, .045, .040, .014), '#d9482b', 0, .035], [G.box(.10, .016, .043), '#ffe7a6', 0, .042], [G.box(.132, .006, .042), '#f0a92a', 0, .020], ...[-.04, .04].map(x => [G.cyl(.012, .012, .046, 10), '#1b1f2e', x, .010, 0, Math.PI / 2])]); g.add(toy);
  scene.add(g);
  const at = (c, x, y, z) => { v.set(x, y, z); c.g.worldToLocal(v); return v; };                                       // a place in the carriage, seen from a person
  const list = [[stu, -1.35, .85], [pa, -1.9, .85], [kid, 1.89, .75], [nod, 2.43, .85], [me, .9, 1.02]];
  let lean = 0, bump = 0;
  /* s.acc: push of the train sideways, s.v: speed, s.near: 0..1 doors open or about to */
  return { g, tick(t, dt, cam, s) {
    lean += (s.acc - lean) * Math.min(1, dt * 4); bump = s.v * (.5 + .5 * Math.sin(t * 13)) * .006; const L = clamp(lean, -1, 1) * .10, dr = s.near, sway = Math.sin(t * 1.9) * .012 * (1 + s.v * 2);
    M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); F.setFromProjectionMatrix(M);
    const see = (c, i) => { S.center.set(list[i][1], list[i][2], .5); return c.g.visible = F.intersectsSphere(S); };
    const lookOut = ss(.15, .8, dr);
    if (see(stu, 0)) { const c = stu, a = lookOut * .9; alive(c, t); c.gaze = 0; c.ly = .22 * (1 - a); c.lx = .15 * a; rot(c.b.hips, 0, 0, L * .5 + sway * .4); sit(c, .46 + bump, .075, .35); rot(c.b.spine, .06, 0, L * .7); rot(c.b.neck, .10 * (1 - a), 0, -L * .5); rot(c.b.head, lerp(.30, -.02, a), .55 * a, -L * .4 + .02 * Math.sin(t * .6)); c.b.mouth.scale.y = 1 + .5 * a;
      hold(c, 'R', [-.012, .955 + bump, .352], [.45, .82, .30], [.12, .38, -.92], null, .010); hold(c, 'L', [.052, .945 + bump + .004 * Math.sin(t * 7), .330], [-.50, .80, .25], [-.25, .30, -.92], null, .004); ph.visible = true; v.set(.012, .985 + bump, .335).applyAxisAngle(up, .10).add(c.g.position); ph.position.copy(v); ph.rotation.set(.55, Math.PI + .10, 0, 'YXZ'); } else ph.visible = false;
    if (see(pa, 1)) { const c = pa, low = ss(.3, 1, dr); alive(c, t); c.ly = .12 * (1 - low); c.lx = .3 * low; c.wander = .5; rot(c.b.hips, 0, 0, L * .4 + sway * .4); sit(c, .46 + bump, .13, .36); rot(c.b.spine, .02, 0, L * .6); rot(c.b.head, lerp(.14, -.02, low), lerp(.08 * Math.sin(t * .4), .5, low), -L * .5); const y = lerp(1.10, .92, low) + bump, z = lerp(.37, .35, low);
      hold(c, 'L', [.232, y - .035, z + .035], [-.62, .75, .12], [0, .15, -1], null, .010); hold(c, 'R', [-.232, y - .035, z + .035], [.62, .75, .12], [0, .15, -1], null, .010); news.visible = true; v.set(0, y + .05, z + .03).applyAxisAngle(up, .04).add(c.g.position); news.position.copy(v); news.rotation.set(lerp(-.22, -.75, low), .04, .015 * Math.sin(t * 2.1)); const f = ss(.93, 1, Math.sin(t * .5)); news.children[1].rotation.y = .20 + .5 * Math.sin(f * Math.PI); } else news.visible = false;
    if (see(kid, 2)) { const c = kid, w = ss(.3, .7, dr); alive(c, t); c.lx = -.2 * w; c.b.hips.position.set(0, .60 + bump, 0); for (const [k, q] of [['L', 0], ['R', 2.4]]) { const n = Math.sin(t * 3.4 + q) * .42 * (1 - w * .5); rot(c.b[k + 'th'], -1.42, k === 'L' ? .10 : -.10, 0); rot(c.b[k + 'kn'], 1.25 + n * .8, 0, 0); rot(c.b[k + 'ft'], .10); } rot(c.b.spine, .03, 0, L + sway); rot(c.b.head, lerp(.18, -.10, w), lerp(.12 * Math.sin(t * .9), -.42, w), .07 * Math.sin(t * 1.1) - L * .6); c.b.mouth.scale.y = 1 + 1.7 * w; c.b.brow.position.y = c.rest.brow.y + .01 * w;
      const go = Math.sin(t * 1.3) * .07; hold(c, 'L', [.075 + go, .860, .365], [-.12, -.12, 1], [-1, -.25, 0], null, .004); const wa = Math.sin(t * 9) * .07 * w; hold(c, 'R', mx3([-.035 + go, .860, .365], [-.36 + wa, 1.50, .20], w), mx3([.12, -.12, 1], [wa * 3, 1, .05], w), mx3([1, -.25, 0], [.1, 0, 1], w), null, .004); toy.visible = true; v.set(.02 + go, .84, .36).multiplyScalar(.74).applyAxisAngle(up, -.12).add(c.g.position); toy.position.copy(v); toy.rotation.y = -.12; toy.position.y += .008; } else toy.visible = false;
    if (see(nod, 3)) { const c = nod, b = t * 1.75, k = Math.pow(Math.abs(Math.cos(b * Math.PI)), 5); alive(c, t); rot(c.b.hips, 0, 0, L * .5); sit(c, .46 + bump, .15, .40); rot(c.b.spine, -.06, 0, L * .6 + .03 * Math.sin(b * Math.PI)); rot(c.b.neck, .06 * k); rot(c.b.head, .04 + .16 * k, -.25 * lookOut, .06 * Math.sin(b * Math.PI) - L * .4); if (Math.sin(t * .31) > -.2) c.b.eyes.scale.y = .08; const p = Math.pow(Math.abs(Math.sin(b * Math.PI)), 3) * .03; hold(c, 'L', [.165, .640 + p, .31], [-.12, -.12, 1], [0, -1, -.1]); hold(c, 'R', [-.165, .640 + .03 - p, .31], [.12, -.12, 1], [0, -1, -.1]); rot(c.b.Rft, -.14 * k); }
    const sd = s.side || 1; put(me.g, .88 * sd, 0, .92, 0, -.60 * sd); list[4][1] = .9 * sd;
    if (see(me, 4)) play(t, s.act ?? ACTS[(s.to + 11) % 6], { L, sw: sway, out: lookOut, bump });
  } };
}
