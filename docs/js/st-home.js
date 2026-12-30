import { THREE, room, cast, motes, sign, font, rr, lerp, ss, loop, clamp, glow } from './core.js';
import { kit, G, put } from './props.js';
import { sit, stand, inHand } from './rig.js';
import { act, tapper, pulse, warp, birds, cat, puffs, say } from './extraA.js';
const D = 20;
const icon = (x, k, X, Y, c) => { // plain signs of our own: envelope, person card, branch
  x.strokeStyle = c; x.fillStyle = c; x.lineWidth = .010; x.lineJoin = x.lineCap = 'round'; x.beginPath();
  if (k === 0) { x.roundRect(X - .036, Y - .025, .072, .050, .008); x.moveTo(X - .034, Y - .020); x.lineTo(X, Y + .006); x.lineTo(X + .034, Y - .020); x.stroke(); }
  if (k === 1) { x.arc(X, Y - .014, .015, 0, 7); x.moveTo(X + .030, Y + .030); x.arc(X, Y + .030, .030, 0, Math.PI, true); x.stroke(); }
  if (k === 2) { for (const [a, b] of [[-.022, -.024], [-.022, .024], [.024, -.012]]) { x.moveTo(X + a + .009, Y + b); x.arc(X + a, Y + b, .009, 0, 7); } x.moveTo(X - .022, Y - .014); x.lineTo(X - .022, Y + .014); x.moveTo(X + .024, Y - .002); x.quadraticCurveTo(X + .022, Y + .012, X - .014, Y + .020); x.stroke(); }
};
export const home = {
  id: 'home', name: 'Mohammed Firas', short: 'Start',
  light: { sky: '#fff0d2', ground: '#8a6a3c', hemi: 1.6, key: '#ffd79a', kp: 2.2, kd: [2, 5, 4], back: '#8fb4ff', bp: 1, bd: [-3, 4, -5], rim: '#ffd9a0', gloss: .38 },
  shots: [{ l: [0, 1.7, -.1, 0, 2.05, -6, 55], p: [0, 1.62, .1, 0, 1.95, -6, 70] }, { l: [-0.05, 1.42, -2.35, -0.72, 1.24, -5.1, 48], p: [-0.1, 1.45, -1.55, -0.52, 1.12, -5.1, 66] }],
  async build({ g, floorMat }) {
    const [r, C] = await Promise.all([room('home', floorMat), cast('c_home')]); g.add(r.g);
    const a = C.dev(), b = C.rider(); g.add(a.g, b.g); put(a.g, -.95, 0, -4.86, 0, .16); put(b.g, .28, 0, -5.35, 0, .10);
    /* laptop on his knees. Every tap turns it round and runs another little program */
    const lap = new THREE.Group(); lap.add(kit([[G.slab(.32, .22, .014, .015), '#c9ced8', 0, 0, 0, -Math.PI / 2], [G.box(.27, .004, .10), '#2a2f3d', 0, .010, -.03], [G.slab(.32, .21, .010, .015), '#c9ced8', 0, .100, .128, .22], [G.cyl(.022, .022, .004, 18), '#f0a92a', 0, .108, .141, Math.PI / 2 + .22]]));
    const code = sign(.29, .18, 900, (x, w, h, n = 0, k = 0) => {
      x.fillStyle = ['#0b1430', '#0c3b3c', '#2a1038', '#10204d', '#30120f'][k]; x.fillRect(0, 0, w, h); const R = (c, a, b, W, H) => { x.fillStyle = c; x.fillRect(a, b, W, H); }, O = (c, a, b, r) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
      if (k === 0) for (let i = 0; i < 9; i++) R(['#f2b33d', '#8fb4ff', '#5fd0b6', '#fff3d8'][(i + n) % 4], .02 + .02 * ((i * 3 + n) % 3), .018 + i * .018, .05 + .12 * Math.abs(Math.sin(i * 2.3 + n)), .007);
      if (k === 1) { const X = .03 + Math.abs((n * .021) % .46 - .23), Y = .03 + Math.abs((n * .017) % .24 - .12); O('#ffdf8e', X, Y, .013); R('#5fd0b6', .012, clamp(Y - .025, .01, .12), .008, .05); R('#ff7a4a', .27, clamp(Y - .02, .01, .12), .008, .05); for (let i = 0; i < 9; i++) R('#2f8a80', .144, i * .02 + .004, .003, .011); }
      if (k === 2) { for (let i = 0; i < 26; i++) { const a = i * 2.4, d = ((i * .37 + n * .035) % 1); O(['#ffd27a', '#ff8ab8', '#ffffff'][i % 3], w / 2 + Math.cos(a) * d * .17, h / 2 + Math.sin(a) * d * .11, .0015 + d * .0042); } O('#fff3d8', w / 2, h / 2, .009 + .003 * Math.sin(n)); }
      if (k === 3) { x.lineWidth = .010; x.lineCap = 'round'; x.strokeStyle = '#f2b33d'; x.beginPath(); x.moveTo(.02, .13); x.lineTo(.10, .13); x.lineTo(.15, .06); x.lineTo(.27, .06); x.stroke(); for (const [a, b] of [[.03, .13], [.10, .13], [.15, .06], [.21, .06], [.265, .06]]) { O('#fff3d8', a, b, .009); O('#10204d', a, b, .0045); } const u = (n * .035) % 1, q = u * .27; const X = .02 + q, Y = X < .10 ? .13 : X < .15 ? lerp(.13, .06, (X - .10) / .05) : .06; O('#ff5a3c', X, Y, .013); }
      if (k === 4) { const e = n % 14 === 0 ? .004 : .022; for (const q of [-1, 1]) { x.fillStyle = '#ffd27a'; rr(x, w / 2 + q * .045 - .009, .066 - e, .018, e * 2, .008); x.fill(); } x.strokeStyle = '#ffd27a'; x.lineWidth = .010; x.lineCap = 'round'; x.beginPath(); x.arc(w / 2, .090, .044, .35, Math.PI - .35); x.stroke(); O('#ff7a6a', w / 2 - .080, .105, .010); O('#ff7a6a', w / 2 + .080, .105, .010); }
    }); code.position.set(0, .1014, .1218); code.rotation.set(-.22, Math.PI, 0, 'YXZ'); lap.add(code); a.g.add(lap); const lg = glow('#8fc4ff', .55, 0); g.add(lg);
    /* her case, stickers of the line on it */
    const cs = kit([[G.slab(.34, .50, .20, .05), '#c04a22', 0, .33, -.10], [G.box(.345, .03, .205), '#f0a92a', 0, .47, 0], [G.box(.345, .03, .205), '#f0a92a', 0, .20, 0], [G.cyl(.007, .007, .40, 8), '#c9ced8', -.08, .76, -.05], [G.cyl(.007, .007, .40, 8), '#c9ced8', .08, .76, -.05], [G.cyl(.014, .014, .20, 10), '#1b1f2e', 0, .96, -.05, 0, 0, Math.PI / 2], ...[-.12, .12].map(x => [G.cyl(.035, .035, .03, 14), '#1b1f2e', x, .035, 0, 0, 0, Math.PI / 2])]); g.add(put(cs, .74, 0, -5.38, 0, -.25));
    /* the machine that puts you in touch */
    const L = ['Email', 'LinkedIn', 'GitHub'];
    const scr = sign(.68, .66, 620, (x, w, h, on = 0) => { x.fillStyle = '#0b1634'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffcf6e'; x.font = font(800, .066); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('Get in touch', .05, .07); L.forEach((s, i) => { const y = .15 + i * .165, k = i === on; rr(x, .04, y, w - .08, .14, .03); x.fillStyle = k ? '#f2b33d' : '#1c2f66'; x.fill(); const c = k ? '#0b1634' : '#fff3d8'; icon(x, i, .115, y + .072, c); x.fillStyle = c; x.font = font(800, .074); x.fillText(s, .19, y + .074); }); });
    g.add(put(scr, 1.2, .92, -4.728));
    /* the ticket it prints */
    const tk = sign(.17, .30, 700, (x, w, h) => { x.fillStyle = '#ffb52e'; rr(x, 0, 0, w, h, .018); x.fill(); x.fillStyle = '#0a1533'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(800, .066); x.fillText('UU9', w / 2, .055); x.fillRect(.02, .098, w - .04, .003); x.lineWidth = .007; x.strokeStyle = '#c04a22'; x.beginPath(); x.moveTo(w / 2, .125); x.lineTo(w / 2, .225); x.stroke(); for (let i = 0; i < 4; i++) { x.beginPath(); x.fillStyle = '#fff3d8'; x.arc(w / 2, .125 + i * .033, .010, 0, 7); x.fill(); x.lineWidth = .004; x.stroke(); } x.fillStyle = '#0a1533'; for (let i = 0; i < 18; i++) x.fillRect(.025 + i * .0068, .250, i * 7 % 3 ? .002 : .0045, .030); }, { alpha: true, two: true }); tk.visible = false; g.add(tk); const tg = glow('#ffd27a', .7, 0); g.add(tg);
    /* bulbs round his name */
    const BN = 52, bl = new THREE.InstancedMesh(new THREE.SphereGeometry(.026, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), BN), bo = new THREE.Object3D(), bc = new THREE.Color(), c0 = new THREE.Color('#7a4a12'), c1 = new THREE.Color('#fff0c0'); bl.frustumCulled = false; bl.userData.nomirror = true;
    for (let i = 0; i < BN; i++) { let d = i / BN * 10.32; const W = 3.62, H = 1.54; let X, Y; if (d < W) { X = -W / 2 + d; Y = H; } else if ((d -= W) < H) { X = W / 2; Y = H - d; } else if ((d -= H) < W) { X = W / 2 - d; Y = 0; } else { d -= W; X = -W / 2; Y = d; } bo.position.set(X, 1.90 + Y, -8.37); bo.updateMatrix(); bl.setMatrixAt(i, bo.matrix); bl.setColorAt(i, c1); } g.add(bl);
    /* the cat and the pigeons */
    const wtc = kit([[G.tor(.037, .0075, 6, 18), '#5a2b1c', 0, 0, 0, 0, Math.PI / 2, 0, 1, 1.05, 1.15], [G.cyl(.019, .019, .008, 18), '#f0b43a', 0, 0, -.044, Math.PI / 2], [G.cyl(.015, .015, .010, 18), '#fff6e2', 0, 0, -.044, Math.PI / 2]]); inHand(b, 'R', wtc, -.012, -.026);
    const kt = cat(); g.add(put(kt, -.47, .467, -4.70, 0, .22)); const hearts = puffs(6, 0, ['#ff6f7d', '#ffb0a0'], .10); g.add(hearts); const stars = puffs(8, 1, ['#ffcf6e', '#fff3d8', '#8fb4ff'], .10); g.add(stars);
    const NB = 5, bd = birds(NB), BP = [[.42, -3.42, .5], [.78, -3.12, -1.1], [.20, -2.92, 2.4], [1.12, -3.52, 2.0], [-.30, -3.30, -.6]]; g.add(bd);
    const wp = warp(r, g, `if(w.z<-8.0&&w.z>-8.396&&abs(w.x)<1.75&&w.y>1.9&&w.y<4.75&&(w.y<3.42||w.y>3.5)){float u=wt-(w.y>3.45?wa.y:wa.x)-(w.x+1.7)*.20;if(u>0.&&u<1.6){float h=sin(u*8.5)*exp(-u*2.6);d.y+=.15*h;d.z+=.16*abs(h);d.x+=.03*h;}}
      if(w.y>1.3&&w.z>-5.60&&w.z<-3.9&&abs(w.x)>1.5&&abs(w.x)<4.){vec2 q=w.xz-vec2(sign(w.x)*2.59,-5.2);float r=length(q),k=smoothstep(.05,.9,r)*smoothstep(-2.98,-2.7,w.x)*(1.-smoothstep(1.1,1.35,r))*smoothstep(1.3,1.8,w.y);d.y+=k*.045*sin(wt*1.3+w.x*2.+q.y*3.);d.x+=k*.03*sin(wt*.9+q.y*2.);}`);
    const m = motes(60, [[-4, .2, -7], [4, 5, -1]], '#ffd596', .035, [.02, .05, 0], .5); g.add(m); let la = -1, lc = -1, came = 0, prog = 0;
    const T1 = tapper('chime', 4.4), T2 = tapper('chime', 4.2), T3 = tapper('sparkle', 3), T4 = tapper('pop', 3), T5 = tapper('purr', 3.4), T6 = tapper('whoosh', 5.2), hub = new THREE.Object3D(); hub.position.set(0, 2.65, -8.3); const flk = new THREE.Object3D(); flk.position.set(.45, .1, -3.25); g.add(hub, flk);
    const A = act(a), B = act(b);
    const TY = { R: [[-.072, .712, .305], [.12, -.10, 1], [0, -1, -.1], [-1, -.7, 0]], L: [[.072, .712, .305], [-.12, -.10, 1], [0, -1, -.1], [1, -.7, 0]] }, CHIN = [[.045, 1.035, .185], [-.55, .80, .10], [-.15, .1, -1], [.8, -1, .3]], PET = [[.440, .828, .20], [.35, -.22, .85], [0, -1, .1], [1, -.3, -.3]], WV = [[.36, 1.42, .18], [-.05, 1, .10], [-.1, 0, 1], [1, -.7, 0]], EDGE = { R: [[-.165, .70, .335], [.05, .1, 1], [1, -.2, 0], [-1, -.6, 0]], L: [[.165, .70, .335], [-.05, .1, 1], [-1, -.2, 0], [1, -.6, 0]] }, KNEE = [[.13, .655, .30], [-.1, -.15, 1], [0, -1, -.1], [1, -.6, 0]];
    const CASE = [[.405, .925, .045], [.05, -.35, .95], [0, -1, -.35], [.45, -1, -.9], .008], HANG = [[-.235, .715, .045], [-.05, -1, .12], [1, 0, -.1], [-1, -.5, -.1]], WR = [[-.36, 1.66, .17], [-.06, 1, .08], [.1, 0, 1], [-1, -.5, -.1]], WATCH = [[.035, 1.13, .30], [.95, .04, -.12], [.05, -.9, -.42], [-1, -.9, .1]], HAIR = [[-.175, 1.57, .085], [.25, .9, -.25], [.95, 0, -.3], [-1, -.1, .35]];
    return { tap: [{ o: b.g, y: 1.2, r: .34, f: T4.f }, { o: kt, y: .18, r: .19, f: T5.f }, { o: a.g, y: .86, r: .40, f: () => { T1.f(); prog = prog % 4 + 1; } }, { o: scr, y: 0, r: .5, f: T2.f }, { o: hub, y: 0, r: 1.5, f: T3.f }, { o: flk, y: 0, r: .55, f: T6.f }],
      tick(t, dt, s) {
      const q = loop(t + 1, D), S = s.since, gr = s.on && S > .5 && S < 3.6, u1 = T1.at(t), u2 = T2.at(t), u3 = T3.at(t), u4 = T4.at(t), u5 = T5.at(t); let u6 = T6.at(t); if (!s.on) came = 0; else if (!came && S > .9) { came = 1; if (u6 > 9) { T6.hit = 1; } }
      T1.cue(u1, .5, 'sparkle'); T2.cue(u2, .8, 'whoosh'); T5.cue(u5, .4, 'pop'); wp.tick(t); wp.wa.value.x = u3 < 9 ? t - u3 : -99; wp.wa.value.y = u3 < 9 ? t - u3 + .25 : -99;
      /* him: works, thinks, gets it, pets the cat, and always has a moment for whoever steps off the train */
      const show = pulse(u1, .05, 3.9, .5), pet = u5 < 3 || (q > 11.4 && q < 14.6), think = q > 4.6 && q < 7.2, idea = q >= 7.2 && q < 8.4, hello = gr || u4 < .1 || (q > 15.4 && q < 18.2), her = q > 9.4 && q < 11.2;
      { sit(a, .47, .10, .36); lap.position.set(0, .625 + .05 * show, .31 + .035 * show); lap.rotation.set(-.10 * show, Math.PI * show, 0); A.begin(t);
        if (show > .02) { A.cam(s).body(-.02, 0, 0).tilt(.10).mood(1, .35 + .3 * Math.sin(t * 6) * show, .9).hand('R', EDGE.R, 11).hand('L', EDGE.L, 11).off('R', 0, .05 * show, .03 * show).off('L', 0, .05 * show, .03 * show); }
        else if (hello) { A.cam(s).body(-.04, .05, .03).tilt(-.10).mood(1, .5 * say(t) * (gr ? 1 : .2) + .1, .9).nod(gr ? .07 * Math.sin(S * 7) * ss(2.2, 2.6, S) : 0).hand('R', TY.R); if (gr || q > 16.1) A.wave('L', t, WV); else A.hand('L', TY.L); }
        else if (pet) { A.look(-.47, .74, -4.66, .3).body(.10, .10, -.10).tilt(-.16).mood(.9, .1, .5).hand('R', TY.R).hand('L', PET, 8).off('L', .02 * Math.sin(t * 3.2), .012 * Math.sin(t * 3.2 + 1.2), .035 * Math.cos(t * 3.2)); }
        else if (think) { A.look(-2.4, 2.6, -2.2).body(.02, -.05, .04).tilt(.13).mood(.25, 0, .7).hand('R', TY.R).hand('L', CHIN, 7); }
        else if (idea) { A.cam(s).body(-.06, 0, 0).mood(1, .7, 1.3).tilt(-.06).hand('R', TY.R).hand('L', [[.24, 1.22, .24], [-.1, 1, .1], [-.4, 0, 1], [1, -.8, 0]], 13); }
        else if (her) { A.at(b, .3).body(.06, .05, 0).tilt(-.10).mood(.9, .45 * say(t), .7).hand('R', TY.R).hand('L', TY.L); }
        else { const fast = q > 8.4 && q < 9.4 ? 1.5 : 1, k = Math.sin(t * 1.7) > -.7 ? 1 : 0; A.look(-.95 + .05 * Math.sin(t * .9), .80, -4.42).body(.10 + .03 * fast, 0, .015 * Math.sin(t * .8)).tilt(.05 * Math.sin(t * .5)).mood(.45, 0, .1 + .3 * Math.sin(t * .6)).hand('R', TY.R).hand('L', TY.L).off('R', .02 * Math.sin(t * 2.1) * k, .014 * Math.abs(Math.sin(t * 8.4)) * k, .01 * Math.sin(t * 3.3)).off('L', .02 * Math.sin(t * 1.7) * k, .014 * Math.abs(Math.sin(t * 8.4 + 1.6)) * k); }
        A.end(dt); }
      lg.visible = show < .2; lg.position.set(-.89, .80, -4.45); lg.material.opacity = .16; const k = Math.floor(t * (show > .02 ? 14 : 3)), pk = show > .02 ? prog : 0; if (k !== lc) { lc = k; code.redraw(k, pk); }
      /* her: just off the last train, waiting for the next */
      { const hi = gr && S > .8 || u4 < 2.4, jump = u4 < 2.4 ? Math.abs(Math.sin(u4 * 6.5)) * .045 * (1 - ss(.9, 1.4, u4)) : 0, sh = Math.sin(t * .42), look = q > 9.4 && q < 11.2, cat = q > 11.6 && q < 14.4;
        b.b.hips.position.x = .028 * sh; stand(b, .09, .05, -.04, .010 + .012 * Math.abs(sh)); b.g.position.y = jump; b.b.hips.rotation.z = -.05 * sh; B.begin(t).hand('L', CASE, 14);
        if (hi) B.cam(s).body(-.03, 0, .05).tilt(.12).mood(1, .5 * say(t + 2), .9).wave('R', t, WR);
        else if (look) B.at(a, .28).body(0, 0, .03 - .04 * sh).tilt(.10).mood(.9, .3 * say(t + 3) * (q > 10.3 ? 1 : 0), .8).hand('R', HANG);
        else if (cat) B.look(-.47, .75, -4.66, .3).body(.10, 0, 0).tilt(.12).mood(.9, 0, .6).hand('R', HANG);
        else if (q > 5 && q < 8) B.look(.24, 1.15, -5.0, .1).body(.06, 0, .02).mood(.3, 0, .5).hand('R', WATCH, 7);
        else if (q > 8 && q < 9.4) B.look(1.9, 4.2, -4.2).tilt(-.06).mood(.5, 0, .8).hand('R', HANG);
        else if (q > 15.4 && q < 17.6) B.cam(s).body(0, 0, .04).tilt(.12).mood(1, 0, .6).hand('R', HAIR, 7);
        else B.look(1.6 * Math.sin(t * .24), 1.7, 1).body(0, 0, -.04 * sh).tilt(.05 * sh).mood(.55, 0, .35).hand('R', HANG, 7).off('R', 0, 0, .02 * sh);
        B.end(dt); }
      /* the cat */
      { kt.tick(t, clamp(ss(0, .4, u5) * (1 - ss(2.6, 3.2, u5)))); kt.happy = pet ? 1 : 0; const lk = Math.sin(t * .37) > .1 ? 1 : 0, y = lk ? .1 : .9 * Math.sin(t * .23), e = Math.min(1, dt * 5) || 1; kt.head.rotation.y += ((pet ? -.35 : y) - kt.head.rotation.y) * e; kt.head.rotation.z += ((pet ? -.28 + .06 * Math.sin(t * 3.2) : .05 * Math.sin(t * .7)) - kt.head.rotation.z) * e; kt.head.rotation.x += ((pet ? -.20 : lk ? -.05 : .10) - kt.head.rotation.x) * e; kt.position.y = .467 + (u5 < .7 ? Math.sin(u5 / .7 * Math.PI) * .12 : 0); hearts.play(u5 - .5, -.47, .86, -4.62, .22, .5); }
      stars.play(u1 - .4, -.95, 1.25, -4.4, .5, .5);
      /* pigeons peck, walk a little, and take a lap of the station when someone hurries */
      for (let i = 0; i < NB; i++) { const p = BP[i], v = u6 - i * .10; if (v > 0 && v < 4.6) { const e = v / 4.6, h = Math.sin(Math.min(1, e * 1.0) * Math.PI), at = z => { const an = z * Math.PI * 2 + i * .35, r = Math.sin(z * Math.PI); return [p[0] + Math.sin(an) * 1.9 * r, .02 + 2.7 * Math.pow(r, .55) + .12 * Math.sin(i * 9), p[1] - (1 - Math.cos(an)) * .55 * r - .3 * r]; }, P = at(e), Q = at(Math.min(1, e + .01)); bd.put(i, P[0], P[1], P[2], Math.atan2(Q[0] - P[0], Q[2] - P[2]), Math.sin(t * 24 + i * 2) * .85 * (e > .9 ? .6 : 1) + .15, -.25 * Math.cos(e * Math.PI) * h); }
        else { const w = loop(t * .8 + i * 1.7, 5), pk = w < 2.4 ? Math.max(0, Math.sin(w * 7.5)) : 0; bd.put(i, p[0] + .05 * Math.sin(t * .3 + i * 2), 0, p[1] + .05 * Math.cos(t * .26 + i), p[2] + .7 * Math.sin(t * .21 + i * 3), 0, pk * .75); } } bd.done();
      /* the ticket */
      tk.visible = u2 < 4; tg.material.opacity = .5 * pulse(u2, 0, 4, .6); if (tk.visible) { const o = ss(0, .7, u2), f = ss(.7, 1.7, u2), e = ss(3.3, 4, u2), nar = s.asp < 1, X = nar ? .30 : .82, Y = nar ? .80 : 1.34; tk.position.set(lerp(1.2, X, f), lerp(lerp(.34, .27, o), Y + .03 * Math.sin(t * 2.4), f) + .9 * e, lerp(lerp(-4.80, -4.60, o), nar ? -2.9 : -3.6, f)); tk.rotation.set(lerp(-1.1, .06 * Math.sin(t * 2), f), Math.PI * 2 * f * (1 - 0) + .25 * Math.sin(t * 1.6) * f, .10 * Math.sin(t * 1.9) * f); tk.scale.setScalar(lerp(1, nar ? 1 : 1.5, f) * (1 - e) + .001); tg.position.copy(tk.position); }
      const n = u2 < 4 ? Math.floor(u2 * 8) % 3 : Math.floor(t / 1.6) % 3; if (n !== la) { la = n; scr.redraw(n); }
      for (let i = 0; i < BN; i++) { const f = u3 < 3 ? Math.pow(.5 + .5 * Math.cos((i / BN * 4 - u3 * 2.2) * Math.PI * 2), 3) : .55 + .45 * Math.sin(t * 1.4 + i * 2.1); bl.setColorAt(i, bc.lerpColors(c0, c1, f)); } bl.instanceColor.needsUpdate = true;
      m.tick(t);
    } };
  }
};
