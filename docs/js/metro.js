// Line U9: one swipe, one stop. The whole trip is a pure function of (leg, t), so it can stop, speed up or turn back anywhere.
import { THREE, room, clamp, lerp, ss, ease, rim, drop, sign, font, rr, glow } from './core.js';
import { STATIONS } from './stations.js';
import { audio } from './sound.js';

const $ = s => document.querySelector(s), root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HALF = 7.05, RUN = 74, HIDE = 15.5;

export async function start(ui) {
  const canvas = $('#gl');
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.info.autoReset = false;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#05070f');
  const cam = new THREE.PerspectiveCamera(60, 1, .08, 80);
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1), key = new THREE.DirectionalLight('#fff', 2), back = new THREE.DirectionalLight('#fff', 1);
  scene.add(hemi, key, key.target, back, back.target);

  /* polished floors: the scene mirrored into a small target */
  const mirror = new THREE.WebGLRenderTarget(256, 256, { samples: 0 }), mcam = new THREE.PerspectiveCamera();
  const RU = { rt: { value: mirror.texture }, px: { value: new THREE.Vector2(1, 1) }, k: { value: .3 }, tint: { value: new THREE.Color('#fff') } };
  const floors = new Set();
  const floorMat = tex => {
    const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }); floors.add(m); m.addEventListener('dispose', () => floors.delete(m));
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { rt: RU.rt, px: RU.px, rk: RU.k, rt2: RU.tint });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wv;').replace('#include <project_vertex>', '#include <project_vertex>\nwv=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D rt;uniform vec2 px;uniform float rk;uniform vec3 rt2;varying vec3 wv;')
        .replace('#include <opaque_fragment>', `vec2 q=gl_FragCoord.xy*px;q.y=1.-q.y;q.x=q.x;vec3 V=normalize(cameraPosition-wv);float fr=.25+.75*pow(1.-clamp(V.y,0.,1.),2.5);
          vec2 w=vec2(.0016,.006);vec3 rc=texture2D(rt,q).rgb*.3+texture2D(rt,q+w).rgb*.2+texture2D(rt,q-w).rgb*.2+texture2D(rt,q+w*vec2(-1.,2.)).rgb*.15+texture2D(rt,q-w*vec2(-1.,2.)).rgb*.15;
          outgoingLight+=pow(rc,vec3(1.1))*rt2*fr*rk;
          #include <opaque_fragment>`);
    };
    return m;
  };

  /* tunnel: lamps and cables streaming past, only drawn where there is no room */
  const TU = { s: { value: 0 }, v: { value: 0 }, a: { value: 0 }, b: { value: 0 }, c: { value: new THREE.Color('#f2b33d') } };
  const tunnel = new THREE.Mesh(new THREE.PlaneGeometry(60, 7).translate(0, 2, -1.15), new THREE.ShaderMaterial({ uniforms: TU,
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float s,v,a,b;uniform vec3 c;varying vec3 p;
      float h(float n){return fract(sin(n)*43758.5);}
      float bar(float x,float w){float e=.03+v*.012;return smoothstep(w+e,w-e*.2,abs(x));}
      void main(){ if(abs(p.x-a)<${HALF.toFixed(2)}||abs(p.x-b)<${HALF.toFixed(2)})discard;
        float x=p.x+s,y=p.y; float lamp=exp(-abs(fract(x/4.8)*4.8-2.4)*(1.1/(1.+v*.08)));
        vec3 col=vec3(.040,.046,.068)*(1.+lamp*1.6);
        float band=smoothstep(.98,.995,y)*smoothstep(1.775,1.76,y); float br=step(.06,fract(y/.13))*mix(smoothstep(.0,.05,abs(fract(x/.42+floor(y/.13)*.5)-.5)),.92,min(1.,v*.35));
        col=mix(col,vec3(.030,.085,.32)*(.35+br*.65)*(.45+lamp*1.5),band);
        float gold=smoothstep(.022,.012,abs(y-.96))+smoothstep(.022,.012,abs(y-1.795)); vec2 q=vec2(fract(x/1.2)*1.2-.6,y-1.375); float an=atan(q.y,q.x),rr=length(q);
        float ros=smoothstep(.02,.0,rr-.17*(.72+.28*abs(cos(an*4.))))*smoothstep(.03,.05,rr); gold+=mix(ros,.12*smoothstep(.17,.10,abs(q.y)),min(1.,v*.3))*band;
        col=mix(col,vec3(.62,.42,.13)*(.3+lamp*1.3),min(1.,gold));
        float seg=fract(x/2.4)*2.4-1.2; col+=vec3(.020,.024,.034)*bar(seg,.07)/(1.+v*.05);
        for(int i=0;i<4;i++){float yy=.42+float(i)*.13;col+=vec3(.05,.045,.05)*(1.+lamp*2.)*smoothstep(.035,.0,abs(y-yy-.02*sin(x*1.3+float(i))));}
        float id=floor(x/4.8),lx=fract(x/4.8)*4.8-2.4; float st=.10+v*.05;
        float on=smoothstep(st+.05,st*.3,abs(lx)); float ly=y-2.05;
        col+=c*on*smoothstep(.07,.03,abs(ly))*2.2/(1.+v*.012);
        col+=c*.22*exp(-abs(ly)*2.2)*exp(-abs(lx)*(1.4/(1.+v*.06)));
        float id2=floor(x/14.4),l2=fract(x/14.4)*14.4-7.2; col+=vec3(.15,.4,1.)*.7*smoothstep(.12+v*.05,.0,abs(l2))*smoothstep(.06,.0,abs(y-2.35));
        gl_FragColor=vec4(pow(col,vec3(.75)),1.);}` }));
  scene.add(tunnel);

  /* the train and the first platform */
  const car = await room('car', floorMat); scene.add(car.g); ui.progress(.5);
  const N = car.nodes, glass = new THREE.Mesh(new THREE.PlaneGeometry(13, 1).translate(0, 1.48, .02), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {}, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float a=abs(p.x);if(!(a>1.6&&a<3.5||a>4.1&&a<6.3))discard;float d=fract((p.x+p.y*.7)*.55);gl_FragColor=vec4(vec3(.55,.7,1.)*(.03+.05*smoothstep(.0,.02,d)*smoothstep(.34,.32,d)),1.);}' }));
  scene.add(glass);

  /* line map over the doors, redrawn as the train moves */
  const names = STATIONS.map(s => s.short || s.name);
  let mapState = '';
  const lineMap = sign(1.8, .22, 480, (x, w, h, at = 0, nx = 0, move = false) => {
    x.fillStyle = '#070b17'; x.fillRect(0, 0, w, h); const n = names.length, X = i => .09 + i * (w - .18) / (n - 1), y = .085;
    x.lineCap = 'round'; x.lineWidth = .022; x.strokeStyle = '#27345e'; x.beginPath(); x.moveTo(X(0), y); x.lineTo(X(n - 1), y); x.stroke();
    x.strokeStyle = '#f2b33d'; x.beginPath(); x.moveTo(X(0), y); x.lineTo(X(Math.max(0, at)), y); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    names.forEach((s, i) => { const c = i === nx; x.beginPath(); x.arc(X(i), y, c ? .030 : .021, 0, 7); x.fillStyle = c ? (move ? '#ff7a4a' : '#fff3d8') : i <= at ? '#f2b33d' : '#0d1734'; x.fill(); x.lineWidth = .008; x.strokeStyle = c ? '#fff3d8' : '#f2b33d'; x.stroke(); x.fillStyle = c ? '#fff3d8' : '#93a0c8'; x.font = font(c ? 800 : 600, c ? .034 : .027); x.fillText(s, X(i), y + (i % 2 ? .098 : .068)); });
  });
  lineMap.position.set(0, 2.29, .16); scene.add(lineMap);
  const led = sign(1.24, .15, 420, (x, w, h, s = 'U9  Mohammed Firas') => { x.fillStyle = '#0a0a0c'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffb52e'; x.font = font(800, .115); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, w / 2, h / 2 + .006); });
  led.position.set(0, 2.34, 3.12); scene.add(led);
  /* builder's plate, where train makers put theirs */
  const plate = sign(.5, .095, 700, (x, w, h) => { x.fillStyle = '#b98a3c'; rr(x, 0, 0, w, h, .012); x.fill(); x.fillStyle = '#d9ab58'; rr(x, .006, .006, w - .012, h - .012, .009); x.fill(); x.fillStyle = '#3a2508'; x.textAlign = 'center'; x.font = font(600, .024); x.fillText('Designed and built by', w / 2, .036); x.font = font(800, .040); x.fillText('Claude Duet', w / 2, .076); x.beginPath(); for (const [a, b] of [[.018, .018], [w - .018, .018], [.018, h - .018], [w - .018, h - .018]]) { x.moveTo(a, b); x.arc(a, b, .005, 0, 7); } x.fill(); });
  plate.rotation.x = .5; plate.position.set(0, 2.47, .44); scene.add(plate);

  /* ---- stops ---- */
  const stops = [{ st: -1, shot: DOOR }];
  STATIONS.forEach((s, i) => s.shots.forEach((sh, k) => stops.push({ st: i, shot: sh, k })));
  const live = new Map();
  const load = i => {
    if (i < 0 || i >= STATIONS.length) return Promise.resolve(); if (live.has(i)) return live.get(i).p;
    const e = { ready: false }; live.set(i, e);
    e.p = (async () => { const s = STATIONS[i], g = new THREE.Group(); const o = await s.build({ g, floorMat, R }); if (live.get(i) !== e) { drop(g); return; } e.g = g; e.tick = o.tick; e.o = o; g.visible = false; scene.add(g); if (o.warm !== false) { g.visible = true; const f = g.position.x; g.position.x = 0; light(i); R.compile(g, cam, scene); g.traverse(m => { for (const k of [].concat(m.material || [])) if (k.map) R.initTexture(k.map); }); g.position.x = f; g.visible = false; light(shown); } e.ready = true; })().catch(err => { console.error(err); live.delete(i); });
    return e.p;
  };
  const prune = keep => { for (const [i, e] of live) if (!keep.includes(i) && e.ready) { scene.remove(e.g); drop(e.g); live.delete(i); } };
  let shown = 0;
  function light(i) {
    const L = STATIONS[Math.max(0, i)].light; shown = i;
    hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi; key.color.set(L.key); key.intensity = L.kp; key.position.fromArray(L.kd); back.color.set(L.back); back.intensity = L.bp; back.position.fromArray(L.bd);
    rim.value.set(L.rim); RU.k.value = L.gloss ?? .3; RU.tint.value.set(L.gt || '#ffffff');
  }

  /* ---- camera ---- */
  let W = 1, H = 1, asp = 1, pf = 0;
  const pick = s => { const a = s.l, b = s.p || s.l; return a.map((v, i) => lerp(b[i], v, pf)); };
  const CAR = { l: [0, 1.52, 2.55, 0, 1.40, -1, 62], p: [0, 1.52, 2.66, 0, 1.36, -1, 78] };
  const size = () => {
    W = innerWidth; H = innerHeight; asp = W / H; pf = ss(.75, 1.45, asp); R.setPixelRatio(pr); R.setSize(W, H, false);
    const q = tier > 0 ? .5 : .4; const mw = Math.max(64, Math.min(640, Math.round(W * q))), mh = Math.round(mw / asp); mirror.setSize(mw, mh); cam.aspect = asp;
    RU.px.value.set(1 / (W * pr), 1 / (H * pr)); cam.updateProjectionMatrix();
  };
  let tier = 2, pr = Math.min(devicePixelRatio || 1, 2); if (W * H * pr * pr > 5e6) pr = 1.5;

  /* ---- the trip ---- */
  let cur = 0, want = 0, leg = null, scroll = 0, time = 0, hold = 0, px = 0, py = 0, sx = 0, sy = 0, drag = 0, dragS = 0;
  const ride = l => stops[l.from].st !== stops[l.to].st;
  const begin = to => {
    leg = { from: cur, to, t: 0, r: 0, dir: Math.sign(to - cur) || 1 }; leg.ride = ride(leg); leg.dur = leg.ride ? (cur === 0 || to === 0 ? 5.0 : 4.3) : 1.7;
    if (leg.ride) { load(stops[to].st); audio.depart(); } ui.leave(leg.ride, stops[to].st, STATIONS);
    if (leg.ride && stops[to].st >= 0) led.redraw('U9  ' + STATIONS[stops[to].st].name);
  };
  function go(i) { want = clamp(i, 0, stops.length - 1); ui.hint(false); steer(); }
  function steer() {
    if (!leg) { if (want !== cur) begin(want); return; }
    if (want === leg.to) { leg.sign = 1; return; }
    const A = stops[leg.from].st, Z = stops[want].st;
    if (want === leg.from || (leg.ride && Z === A)) { leg.sign = -1; return; }
    if (leg.ride && leg.t < .52 && Z !== A) { leg.to = want; leg.sign = 1; load(Z); if (Z >= 0) led.redraw('U9  ' + STATIONS[Z].name); ui.leave(true, Z, STATIONS); return; }
    leg.sign = 1; // past the middle: arrive first, then carry on
  }
  function arrive(i) {
    const from = leg; cur = i; leg = null; const s = stops[i].st;
    if (from.ride) audio.arrive(s); audio.place(s < 0 ? null : STATIONS[s].id);
    ui.arrive(i, s, STATIONS, stops); const near = [s, s + 1, s - 1]; prune([...near, ...(want !== i ? [stops[want].st] : [])]); near.forEach((k, n) => setTimeout(() => { if (!leg || n === 0) load(k); }, n * 250));
    if (want !== cur) begin(want);
  }
  const V3 = () => new THREE.Vector3(), camP = V3(), camT = V3();
  function mix(a, b, e) { camP.set(lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)); camT.set(lerp(a[3], b[3], e), lerp(a[4], b[4], e), lerp(a[5], b[5], e)); cam.fov = lerp(a[6], b[6], e); }
  // stay square to the doorway until the camera is through it, then drift to an off-centre view
  function doorMix(car, room, q) { mix(car, room, q); if (room[2] < 0) camP.x = lerp(car[0], room[0], ss(.70, 1, q)); }
  const wobble = (s, a) => { const o = s.slice(); if (!reduce) { o[0] += Math.sin(time * .31) * .035 * a; o[1] += Math.sin(time * .43) * .02 * a; } o[0] += sx * .28 * a; o[1] -= sy * .10 * a; return o; };

  function pose(dt) {
    let far = 0, near = 0, A = stops[cur].st, xa = 0, xb = 999, B = null, speed = 0, vis = 1;
    if (!leg) { mix(wobble(pick(stops[cur].shot), 1), wobble(pick(stops[cur].shot), 1), 0); near = 0; far = A < 0 ? 0 : 1; }
    else if (!leg.ride) { const e = ease(leg.t); mix(wobble(pick(stops[leg.from].shot), 1), wobble(pick(stops[leg.to].shot), 1), e); far = 1; }
    else {
      const t = leg.t, a = stops[leg.from], b = stops[leg.to], C = pick(CAR); A = a.st; B = b.st;
      const m = clamp((t - .27) / .46), e = m < .5 ? 4 * m * m * m : 1 - Math.pow(-2 * m + 2, 3) / 2; speed = (m > 0 && m < 1) ? 12 * Math.pow(Math.min(m, 1 - m), 2) / 3 : 0;
      xa = -leg.dir * RUN * e; xb = leg.dir * RUN * (1 - e);
      const o = v => v < 0; // the boarding platform is behind the train
      if (t < .5) { const k = ease(clamp(t / .25)); doorMix(C, wobble(pick(a.shot), 1 - k), 1 - k); if (o(A)) near = 1 - ss(.17, .27, t); else far = 1 - ss(.15, .27, t); if (o(A)) near = Math.min(near, ss(0, .09, t)); }
      else { const k = ease(clamp((t - .75) / .25)); doorMix(C, wobble(pick(b.shot), k), k); if (o(B)) near = Math.min(ss(.73, .83, t), 1 - ss(.91, 1, t)); else far = ss(.73, .85, t); }
      if (!reduce) { camP.y += Math.sin(time * 31) * .0035 * speed + Math.sin(time * 13) * .004 * speed; camP.x += Math.sin(time * 9) * .006 * speed; cam.rotation.z = 0; }
      vis = reduce ? Math.max(ss(.10, .0, t), ss(.90, 1, t)) : 1;
    }
    scroll += dt * speed * 46 * (leg ? leg.dir * Math.sign(leg.r || 1) : 1);
    if (leg && leg.ride && hold) scroll += dt * 46 * leg.dir;
    TU.s.value = scroll; TU.v.value = hold && leg ? 12 : speed * 12;
    N.fl.position.x = -far * .74; N.fr.position.x = far * .74; N.nl.position.x = -near * .74; N.nr.position.x = near * .74;
    const outside = A < 0 && (!leg || leg.t < .3) || (leg && leg.ride && B < 0 && leg.t > .7); N.ext.visible = outside; led.visible = outside; N.nl.visible = N.nr.visible = camP.z > 2.7 || near > 0 || outside;
    const sa = A >= 0 && live.get(A), sb = B != null && B >= 0 && live.get(B);
    for (const [i, e] of live) { if (!e.ready) continue; const x = i === A ? xa : i === B ? xb : 999; e.x = x; const on = Math.abs(x) < HIDE; e.g.visible = on; e.g.position.x = x; if (on) { const at = !leg && i === A; e.tick(time, dt, { on: at || (leg && !leg.ride), shot: stops[leg ? leg.to : cur].k || 0, cam, asp, since: at ? (e.s = (e.s || 0) + dt) : (e.s = leg && leg.ride ? 0 : e.s || 0) }); } }
    const lit = leg && leg.ride && leg.t > .5 ? B : A; if (lit !== shown && lit != null) light(lit);
    TU.a.value = A >= 0 ? xa : 999; TU.b.value = B != null && B >= 0 ? xb : 999; if (A < 0 && !leg) TU.a.value = 999;
    TU.c.value.set(STATIONS[Math.max(0, B != null && leg && leg.t > .5 ? B : A)].light.key);
    const inRoom = camP.z < 0 || (!leg && A >= 0), tr = clamp(1 - camP.z / 1.2);
    car.g.visible = camP.z > -.25; glass.visible = lineMap.visible = plate.visible = car.g.visible; tunnel.visible = camP.z > -1.0;
    const key2 = (leg && leg.ride ? (leg.t > .5 ? leg.to : leg.from) + 'm' : cur + 's'); if (key2 !== mapState) { mapState = key2; const s = Math.max(0, leg && leg.ride ? stops[leg.t > .5 ? leg.to : leg.from].st : A); lineMap.redraw(s, leg && leg.ride ? Math.max(0, stops[leg.to].st) : s, !!leg); }
    // on a phone the card covers the bottom, so the picture is lifted
    const lift = (1 - pf) * .085 * (leg && leg.ride ? 0 : 1); const slide = A < 0 && !leg || leg && leg.ride ? 0 : pf * .065; if (dt < .002) { lifted = lift; slid = slide; } lifted += (lift - lifted) * Math.min(1, dt * 4); slid += (slide - slid) * Math.min(1, dt * 3);
    cam.position.copy(camP); cam.lookAt(camT); cam.setViewOffset(W, H, -W * slid, H * lifted, W, H);
    ui.fade(vis); return speed;
  }
  let lifted = 0, slid = 0;
  const clipP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function reflect() {
    // flip the world under y=0: same camera, scene scaled by -1 in y
    floors.forEach(m => { m.visible = false; }); const vis = []; scene.traverse(o => { if (o.userData.nomirror && o.visible) { o.visible = false; vis.push(o); } });
    mcam.copy(cam); mcam.matrixAutoUpdate = false; mcam.position.set(cam.position.x, -cam.position.y, cam.position.z);
    const up = new THREE.Vector3(0, 1, 0), tgt = camT.clone(); tgt.y *= -1; mcam.up.copy(up); mcam.lookAt(tgt); mcam.updateMatrix(); mcam.updateMatrixWorld(true); mcam.projectionMatrix.copy(cam.projectionMatrix);
    // matching view offset, mirrored
    mcam.setViewOffset(W, H, -W * slid, -H * lifted, W, H); R.clippingPlanes = [clipP]; R.setRenderTarget(mirror); R.clear(); R.render(scene, mcam); R.setRenderTarget(null); R.clippingPlanes = []; floors.forEach(m => { m.visible = true; }); vis.forEach(o => { o.visible = true; });
  }
  let last = 0, slow = 0, fastN = 0, frames = 0, acc = 0;
  function frame(now) {
    const raw = Math.min(.25, (now - last) / 1000 || .016); last = now; const dt = Math.min(raw, .05); if (!reduce) time += dt;
    step(dt); 
    // quality follows the phone it is on
    if (!window.__noauto && !document.hidden && raw < .2) { acc += raw; frames++; if (acc > 1.2) { const f = acc / frames; acc = frames = 0; if (f > 1 / 42) { slow++; fastN = 0; } else slow = 0; if (slow >= 2 && tier >= 0) { slow = 0; if (pr > 1.5) pr = 1.5; else if (tier === 2) tier = 1; else if (pr > 1.1) pr = 1.1; else if (tier === 1) tier = 0; else if (pr > .8) pr = .8; size(); } } }
    requestAnimationFrame(frame);
  }
  function step(dt) {
    sx += (px - sx) * Math.min(1, dt * 3); sy += (py - sy) * Math.min(1, dt * 3);
    if (leg) {
      const s = leg.sign ?? 1, rush = want !== leg.to && s > 0 ? 1.9 : 1; leg.r += (s * rush - leg.r) * Math.min(1, dt * 9);
      const B = stops[leg.to].st, ok = !leg.ride || B < 0 || (live.get(B) && live.get(B).ready);
      let nt = leg.t + leg.r * dt / leg.dur; hold = 0; if (leg.ride && !ok && nt > .5) { nt = .5; hold = 1; load(B); }
      if (reduce) nt = leg.t + s * dt / .9; leg.t = clamp(nt); if (leg.t >= 1 && s > 0) arrive(leg.to); else if (leg.t <= 0 && s < 0) arrive(leg.from);
    }
    pose(dt); R.info.reset(); if (tier > 0 && RU.k.value > 0 && (camP.z < 3 || stops[cur].st < 0)) reflect(); else if (tier === 0) RU.k.value = 0; R.render(scene, cam);
  }

  /* ---- one gesture, one stop ---- */
  let wheel = 0, lock = 0, took = -1e4, lastW = 0, lastD = 0;
  addEventListener('wheel', e => { if (ui.open()) return; e.preventDefault(); const n = e.timeStamp, d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (n - lastW > 180) { wheel = 0; lock = 0; } const surge = Math.abs(d) > lastD * 1.8 && Math.abs(d) > 40 && n - lock > 650; lastW = n; lastD = Math.abs(d); if ((lock && !surge) || n - took < 600 || (leg && want !== leg.to)) return; wheel += d; if (Math.abs(wheel) > 28 || surge) { go(want + Math.sign(d)); wheel = 0; lock = took = n; } }, { passive: false });
  let td = null;
  addEventListener('pointerdown', e => { if (ui.open() || e.target.closest('button')) return; td = { x: e.clientX, y: e.clientY, id: e.pointerId, done: false }; audio.wake(); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) { px = e.clientX / W * 2 - 1; py = e.clientY / H * 2 - 1; } if (!td || td.id !== e.pointerId || td.done) return; const dx = e.clientX - td.x, dy = e.clientY - td.y; px = clamp(-dx / 160, -1, 1); const d = Math.abs(dy) >= Math.abs(dx) ? -dy : -dx; if (Math.abs(d) > Math.min(56, H * .08)) { td.done = true; px = 0; go(want + Math.sign(d)); } });
  const end = e => { if (!td || td.id !== e.pointerId) return; if (!td.done && Math.hypot(e.clientX - td.x, e.clientY - td.y) < 8 && cur === 0 && !leg) go(1); if (td.done) eat = e.timeStamp; td = null; if (e.pointerType !== 'mouse') px = py = 0; };
  let eat = -1e4; addEventListener('click', e => { if (e.timeStamp - eat < 350 && e.target.closest('a')) { e.preventDefault(); e.stopPropagation(); } }, true); addEventListener('dragstart', e => e.preventDefault());
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  addEventListener('keydown', e => { if (ui.open()) return; const k = e.key; if (e.target.closest('a,button') && (k === ' ' || k === 'Enter')) return; const m = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[k]; if (m) { e.preventDefault(); go(want + m); } if (k === 'Home') go(0); if (k === 'End') go(stops.length - 1); });
  addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 250));
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ui.lost(); });

  size(); light(0); await load(0); ui.progress(1);
  const first = stops.findIndex(s => s.st >= 0 && '#' + STATIONS[s.st].id === location.hash); if (first > 0) { await load(stops[first].st); cur = want = first; }
  R.compile(scene, cam); step(.016); leg = { from: cur, to: cur, ride: false }; arrive(cur); ui.ready();
  const api = { go, next: d => go(want + d), stopOf: id => stops.findIndex(s => s.st >= 0 && STATIONS[s.st].id === id), get cur() { return cur; }, get want() { return want; }, get leg() { return leg; }, stops, live, load, step, R, scene, cam, set(i, t = 0) { time = t; cur = want = i; leg = null; ui.arrive(i, stops[i].st, STATIONS, stops); }, at(l, t) { leg = { dir: Math.sign(l[1] - l[0]), r: 0, sign: 1, dur: 4, ...{ from: l[0], to: l[1], t } }; leg.ride = ride(leg); leg.r = 0; cur = l[0]; want = l[1]; }, freeze(v) { frozen = v; }, info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, tier, pr }) };
  let frozen = !!window.__frozen; window.__m = api; if (!frozen) requestAnimationFrame(frame); return api;
}
const DOOR = { l: [0, 1.75, 9.4, 0, 1.75, 3, 42], p: [0, 1.7, 8.6, 0, 1.66, 3, 52] };
