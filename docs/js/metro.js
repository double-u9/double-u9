// Line UU9: one swipe, one stop. The whole trip is a pure function of (leg, t), so it can stop, speed up or turn back anywhere.
import { THREE, room, clamp, lerp, ss, ease, rim, drop, sign, font, rr, glow, V } from './core.js';
import { STATIONS } from './stations.js';
import { audio } from './sound.js';
import { DATA } from './data.js';
import { riders } from './riders.js';
import { lens, hero, CRANE, SIGNS } from './fx.js';

const $ = s => document.querySelector(s), root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HALF = 7.05, RUN = 74, HIDE = 15.5;

export async function start(ui) {
  /* real progress: the engine first, then each of the five files the first view needs, all fetched side by side */
  { const need = ['car.bin', 'car.webp', 'home.bin', 'home.webp', 'c_home.bin'], got = new Set(); ui.progress(.18); need.slice(2).forEach(n => fetch(`a/${n}${V}`).catch(() => 0));
    try { const see = l => { for (const e of l) for (const n of need) if (e.name.includes('/a/' + n)) got.add(n); ui.progress(.18 + .15 * got.size); }; new PerformanceObserver(l => see(l.getEntries())).observe({ type: 'resource', buffered: true }); } catch { } }
  const canvas = $('#gl');
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.info.autoReset = false;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#05070f');
  const cam = new THREE.PerspectiveCamera(60, 1, .08, 80);
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1), key = new THREE.DirectionalLight('#fff', 2), back = new THREE.DirectionalLight('#fff', 1);
  scene.add(hemi, key, key.target, back, back.target);

  const fx = lens(R); let closeK = 0;

  /* polished floors: the scene mirrored into a small target */
  const mirror = new THREE.WebGLRenderTarget(256, 256, { samples: 0 }), mcam = new THREE.PerspectiveCamera();
  const RU = { rt: { value: mirror.texture }, px: { value: new THREE.Vector2(1, 1) }, k: { value: .3 }, tint: { value: new THREE.Color('#fff') } };
  /* lights of the line passing outside: the same bands cross the tunnel wall, the car walls, the floor and the people.
     sA is the colour of the stop left behind, sB of the one ahead; the border between them (sf) runs along the train. */
  const SW = { ss: { value: 0 }, sv: { value: 0 }, sk: { value: 0 }, sA: { value: new THREE.Color('#f2b33d') }, sB: { value: new THREE.Color('#f2b33d') }, sf: { value: 0 }, sd: { value: 1 }, sl: { value: 0 }, sm: { value: 0 } };
  const SWG = `uniform float ss,sv,sk,sf,sd,sl,sm;uniform vec3 sA,sB;
    vec3 lineCol(float x){return mix(sA,sB,smoothstep(-5.,5.,(x-sf)*sd));}
    float sweep(float x){float d=(fract((x+ss)/26.)-.5)*26.,w=1.5+sv*.16;return exp(-d*d/(w*w));}
    float flood(float x){return sl*smoothstep(-9.,5.,x*sd+(sl*2.-1.)*9.);}
    vec3 passing(vec3 p){float x=p.x-(p.y-1.4)*.7*sd;return lineCol(p.x)*(sweep(x)*sk+flood(p.x)*.55);}`;
  const swJS = x => { const d = ((((x + SW.ss.value) / 26) % 1 + 1) % 1 - .5) * 26, w = 1.5 + SW.sv.value * .16; return Math.exp(-d * d / (w * w)) * SW.sk.value + .6 * SW.sl.value; };
  const floors = new Set();
  const floorMat = tex => {
    const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }); floors.add(m); m.addEventListener('dispose', () => floors.delete(m));
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { rt: RU.rt, px: RU.px, rk: RU.k, rt2: RU.tint }, SW);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wv;').replace('#include <project_vertex>', '#include <project_vertex>\nwv=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D rt;uniform vec2 px;uniform float rk;uniform vec3 rt2;varying vec3 wv;' + SWG)
        .replace('#include <opaque_fragment>', `vec2 q=gl_FragCoord.xy*px;q.y=1.-q.y;q.x=q.x;vec3 V=normalize(cameraPosition-wv);float fr=.25+.75*pow(1.-clamp(V.y,0.,1.),2.5);
          vec2 w=vec2(.0016,.006);vec3 rc=texture2D(rt,q).rgb*.3+texture2D(rt,q+w).rgb*.2+texture2D(rt,q-w).rgb*.2+texture2D(rt,q+w*vec2(-1.,2.)).rgb*.15+texture2D(rt,q-w*vec2(-1.,2.)).rgb*.15;
          outgoingLight+=pow(rc,vec3(1.1))*rt2*fr*rk;if(wv.z>-.2&&sm+sk+sl>.004)outgoingLight*=mix(1.,.28,sm)+passing(wv)*2.;
          #include <opaque_fragment>`);
    };
    return m;
  };

  /* tunnel: lamps and cables streaming past, only drawn where there is no room */
  const TU = { s: { value: 0 }, v: { value: 0 }, a: { value: 0 }, b: { value: 0 }, c: { value: new THREE.Color('#f2b33d') }, ...SW };
  const tunnel = new THREE.Mesh(new THREE.PlaneGeometry(60, 7).translate(0, 2, -1.15), new THREE.ShaderMaterial({ uniforms: TU,
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float s,v,a,b;uniform vec3 c;varying vec3 p;${SWG}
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
        vec3 lc=lineCol(p.x);float go=min(1.,v*.12);
        for(int i=0;i<2;i++){float yy=(i==0?1.12:1.92)+.035*sin(x*.21+float(i)*2.)+.012*sin(x*.63);float q=abs(y-yy);col+=lc*(smoothstep(.026,.008,q)*(.7+.9*go)+.10*exp(-q*9.)*(.5+go));} // the line itself runs alongside
        float sweepI=sweep(p.x);col+=lc*(col*8.+.10)*sweepI*sk*1.8;col+=lc*exp(-abs(y-1.6)*1.1)*sweepI*sk*.45;
        float fo=flood(p.x);col+=lc*fo*(col*4.+.10+.22*exp(-abs(y-1.5)*.9));
        gl_FragColor=vec4(pow(col,vec3(.75)),1.);}` }));
  scene.add(tunnel);

  /* the train and the first platform */
  const car = await room('car', floorMat);
  car.mat.onBeforeCompile = s => { Object.assign(s.uniforms, SW); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wv;').replace('#include <project_vertex>', '#include <project_vertex>\nwv=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wv;' + SWG).replace('#include <opaque_fragment>', 'if(sm+sk+sl>.004&&wv.z<3.02)outgoingLight*=mix(1.,.27+.45*smoothstep(2.25,2.62,wv.y),sm)+passing(wv)*(1.8-1.0*smoothstep(1.9,2.6,wv.y));\n#include <opaque_fragment>'); };
  scene.add(car.g);
  const N = car.nodes, glass = new THREE.Mesh(new THREE.PlaneGeometry(13, 1).translate(0, 1.48, .02), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {}, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float a=abs(p.x);if(!(a>1.6&&a<3.5||a>4.1&&a<6.3))discard;float d=fract((p.x+p.y*.7)*.55);gl_FragColor=vec4(vec3(.55,.7,1.)*(.03+.05*smoothstep(.0,.02,d)*smoothstep(.34,.32,d)),1.);}' }));
  scene.add(glass);

  /* woven seats: a pattern of our own laid over the cushions */
  { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#d6e9ea'; x.fillRect(0, 0, 256, 256); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.save(); x.translate(i * 64 + 32, j * 64 + 32); x.rotate((i + j) % 2 ? 0 : Math.PI / 2); x.fillStyle = '#ffffff'; x.fillRect(-24, -24, 48, 14); x.fillStyle = (i + j) % 2 ? '#f0a92a' : '#ff7a4a'; x.beginPath(); x.arc(0, 8, 13, Math.PI, 0); x.fill(); x.fillStyle = '#2c6f86'; x.fillRect(-24, 12, 48, 8); x.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const q = new THREE.PlaneGeometry(.40, .36), k = q.attributes.uv; for (let i = 0; i < 4; i++) k.setXY(i, k.getX(i) * 1.6, k.getY(i) * 1.44); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const m = new THREE.InstancedMesh(q, new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), 16), d = new THREE.Object3D(); let n = 0;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (const b of [0, 1]) { d.position.set(s * (1.35 + i * .52), b ? .74 : SEAT[0], b ? SEAT[1] : .40); d.rotation.set(b ? SEAT[2] : -Math.PI / 2, 0, 0); d.updateMatrix(); m.setMatrixAt(n++, d.matrix); } m.frustumCulled = false; car.g.add(m); }
  /* livery and the platform board, drawn sharp */
  const paint = new THREE.Group(); scene.add(paint);
  { const d = sign(2.3, .72, 300, (x, w, h) => { x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = '#fff3d8'; x.font = font(800, .66); x.fillText('UU9', .04, .54); x.fillStyle = '#f0a92a'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(1.30 + i * .27, .54); x.lineTo(1.48 + i * .27, .07); x.lineTo(1.62 + i * .27, .07); x.lineTo(1.44 + i * .27, .54); x.fill(); x.fillStyle = i ? '#fff3d8' : '#e5532d'; } }, { alpha: true });
    for (const s of [-1, 1]) for (const X of [2.05, 5.3]) { const m = s < 0 && X < 3 ? d : new THREE.Mesh(d.geometry, d.material); m.position.set(s * X, .47, 3.082); paint.add(m); }
    const b = sign(2.2, .52, 300, (x, w, h) => { x.fillStyle = '#fff3d8'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = font(800, .44); x.fillText('Line UU9', .52, h / 2 + .02); x.beginPath(); x.fillStyle = '#ffb52e'; x.arc(.24, h / 2, .239, 0, 7); x.fill(); x.fillStyle = '#0a1533'; x.beginPath(); x.arc(.24, h / 2, .13, 0, 7); x.fill(); x.fillStyle = '#fff3d8'; x.beginPath(); x.arc(.24, h / 2, .065, 0, 7); x.fill(); }, { alpha: true }); b.position.set(-.146, 2.975, 5.02); b.scale.setScalar(.90); paint.add(b); }
  /* advertisements over the windows: the line sells its own stops */
  const AD = [['Lost: one bear', 'Radiohead, stop 1', '#c4381f', '#ffd9a0', '#ff8a4a'], ['Texture lab', 'Touch everything, stop 8', '#7a3f7e', '#ffe2ee', '#ff9ac4'], ['Your move', 'Checkmate, stop 3', '#0f3d3a', '#eafff4', '#3fd6a4'], ['Tickets, please', 'KINO, stop 6', '#6b1420', '#ffe7c2', '#f0a92a'], ['Ask the owl', 'Legal, stop 4', '#21402f', '#fff3d8', '#d9a441'], ['Wave back', 'VI, stop 2', '#123a8a', '#e6f2ff', '#5fc4ff']];
  const ads = sign(3.6, .19 * 2, 420, (x, w, h) => AD.forEach(([a, b, c, f, k], i) => { const X = (i % 3) * 1.2, Y = i < 3 ? 0 : .19; x.fillStyle = c; x.fillRect(X, Y, 1.2, .19); x.save(); x.beginPath(); x.rect(X, Y, 1.2, .19); x.clip(); x.fillStyle = k; if (i % 2) { x.beginPath(); x.arc(X + 1.02, Y + .12, .15, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(X + 1.02, Y + .12, .075, 0, 7); x.fill(); } else for (let n = 0; n < 5; n++) { x.beginPath(); x.moveTo(X + .84 + n * .085, Y + .19); x.lineTo(X + .92 + n * .085, Y); x.lineTo(X + .955 + n * .085, Y); x.lineTo(X + .875 + n * .085, Y + .19); x.fill(); } x.restore(); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = f; x.font = font(800, .084); x.fillText(a, X + .045, Y + .072); x.font = font(600, .043); x.fillText(b, X + .047, Y + .143); }));
  { const G0 = [], pos = [[-1.98, 0], [-3.35, 1], [-4.72, 2], [1.98, 3], [3.35, 4], [4.72, 5]], P = [], U = [], I = []; for (const [X, i] of pos) { const o = P.length / 3, u = (i % 3) / 3, v0 = i < 3 ? .5 : 0; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(X + (a - .5) * 1.24, 2.085 + b * .17, .128); U.push(u + a / 3, v0 + b * .5); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); ads.geometry = q; car.g.add(ads); }
  const M_ACT = {}; let crew = null; riders(scene).then(r => { crew = r; }).catch(e => console.warn(e));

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
  const led = sign(1.24, .15, 420, (x, w, h, s = 'UU9  Mohammed Firas') => { x.fillStyle = '#0a0a0c'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffb52e'; x.font = font(800, .115); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, w / 2, h / 2 + .006); });
  led.position.set(0, 2.34, 3.12); scene.add(led);
  const plat = hero('door'); scene.add(plat);
  /* ---- stops ---- */
  const stops = [{ st: -1, shot: DOOR }];
  STATIONS.forEach((s, i) => s.shots.forEach((sh, k) => stops.push({ st: i, shot: sh, k })));
  const live = new Map();
  const load = i => {
    if (i < 0 || i >= STATIONS.length) return Promise.resolve(); if (live.has(i)) return live.get(i).p;
    const e = { ready: false }; live.set(i, e);
    e.p = (async () => { const s = STATIONS[i], g = new THREE.Group(); const o = await s.build({ g, floorMat, R }); if (live.get(i) !== e) { drop(g); return; } e.g = g; e.tick = o.tick; e.o = o; e.hero = hero(s.id); if (e.hero) g.add(e.hero); g.traverse(m => { if (m.isMesh && m.redraw) m.layers.enable(SIGNS); }); g.visible = false; scene.add(g); if (o.warm !== false) { g.visible = true; const f = g.position.x; g.position.x = 0; light(i); R.compile(g, cam, scene); g.traverse(m => { for (const k of [].concat(m.material || [])) if (k.map) R.initTexture(k.map); }); g.position.x = f; g.visible = false; light(shown); } e.ready = true; if (o.warm !== false) setTimeout(() => warm(i, e), 400); })().catch(err => { console.error(err); live.delete(i); });
    return e.p;
  };
  /* draw a new room once, small and unseen, while the visitor is standing still: its first real frame then costs nothing extra */
  const WC = new THREE.PerspectiveCamera(110, 1, .08, 80); WC.position.set(0, 1.6, .3);
  function warm(i, e) {
    if (leg || tier < 1 || live.get(i) !== e || e.g.visible || document.hidden) return; const old = scene.children.map(c => c.visible), x = e.g.position.x;
    scene.children.forEach(c => { if (!c.isLight) c.visible = c === e.g; }); floors.forEach(m => { m.visible = false; }); e.g.position.x = 0; R.clippingPlanes = CLIP; R.setRenderTarget(mirror); R.render(scene, WC); R.setRenderTarget(null); R.clippingPlanes = NOCLIP; floors.forEach(m => { m.visible = true; }); e.g.position.x = x; scene.children.forEach((c, n) => { c.visible = old[n]; });
  }
  const prune = keep => { for (const [i, e] of live) if (!keep.includes(i) && e.ready) { scene.remove(e.g); drop(e.g); live.delete(i); } };
  let shown = 0, LT = null; const LC = [hemi.color, hemi.groundColor, key.color, back.color, rim.value, RU.tint.value];
  function blend(k) { LT.a.forEach((c, i) => LC[i].lerp(c, k)); hemi.intensity = lerp(hemi.intensity, LT.n[0], k); key.intensity = lerp(key.intensity, LT.n[1], k); back.intensity = lerp(back.intensity, LT.n[2], k); RU.k.value = tier ? lerp(RU.k.value, LT.n[3], k) : 0; key.position.lerp(LT.v[0], k); back.position.lerp(LT.v[1], k); }
  function light(i, soft) {
    const L = i === 'car' ? CARL : STATIONS[Math.max(0, i)].light; shown = i;
    LT = { a: [L.sky, L.ground, L.key, L.back, L.rim, L.gt || '#ffffff'].map(c => new THREE.Color(c)), n: [L.hemi, L.kp, L.bp, L.gloss ?? .3], v: [new THREE.Vector3(...L.kd), new THREE.Vector3(...L.bd)] }; if (!soft) blend(1);
  }

  /* ---- camera ---- */
  let W = 1, H = 1, asp = 1, pf = 0, tall = 1; // tall: on a shorter phone the picture steps back so signs clear the top bar and feet clear the words
  const pick = s => { const a = s.l, b = s.p || s.l; return a.map((v, i) => lerp(b[i], v, pf)); };
  const CAR = { l: [0, 1.52, 2.55, 0, 1.40, -1, 62], p: [0, 1.52, 2.66, 0, 1.36, -1, 78] };
  const size = () => {
    W = innerWidth; H = innerHeight; asp = W / H; pf = ss(.75, 1.45, asp); tall = 1 + clamp((asp - .465) * 2.6, 0, .24) * (1 - pf); R.setPixelRatio(pr); R.setSize(W, H, false);
    const q = tier > 0 ? .5 : .4; const mw = Math.max(64, Math.min(640, Math.round(W * q))), mh = Math.round(mw / asp); mirror.setSize(mw, mh); cam.aspect = asp;
    RU.px.value.set(1 / (W * pr), 1 / (H * pr)); cam.updateProjectionMatrix();
  };
  let tier = 2, pr = Math.min(devicePixelRatio || 1, 2); if (W * H * pr * pr > 5e6) pr = 1.5;

  /* ---- the trip ---- */
  let cur = 0, want = 0, leg = null, scroll = 0, time = 0, hold = 0, px = 0, py = 0, sx = 0, sy = 0;
  const ride = l => stops[l.from].st !== stops[l.to].st;
  const begin = to => {
    leg = { from: cur, to, t: 0, r: 0, dir: Math.sign(to - cur) || 1 }; leg.ride = ride(leg); leg.dur = leg.ride ? (cur === 0 || to === 0 ? 5.0 : 4.3) : 1.7;
    if (leg.ride) { load(stops[to].st); audio.depart(stops[to].st < 0 ? "home" : STATIONS[stops[to].st].id); } ui.leave(leg.ride, stops[to].st, STATIONS);
    if (leg.ride && stops[to].st >= 0) led.redraw('UU9  ' + STATIONS[stops[to].st].name);
  };
  function go(i) { want = clamp(i, 0, stops.length - 1); ui.hint(false); steer(); }
  function steer() {
    if (!leg) { if (want !== cur) begin(want); return; }
    if (want === leg.to) { leg.sign = 1; return; }
    const A = stops[leg.from].st, Z = stops[want].st;
    if (want === leg.from || (leg.ride && Z === A)) { leg.sign = -1; return; }
    if (leg.ride && leg.t < .52 && Z !== A) { leg.to = want; leg.sign = 1; load(Z); if (Z >= 0) led.redraw('UU9  ' + STATIONS[Z].name); ui.leave(true, Z, STATIONS); return; }
    leg.sign = 1; // past the middle: arrive first, then carry on
  }
  function arrive(i) {
    const from = leg; cur = i; leg = null; const s = stops[i].st;
    if (from.ride) audio.arrive(s); audio.place(s < 0 ? "home" : STATIONS[s].id);
    ui.arrive(i, s, STATIONS, stops); if (s >= 0) load(s).then(() => { if (cur === i && !leg && taps().length) ui.tip(); }); const near = [s, s + 1, s - 1]; prune([...near, ...(want !== i ? [stops[want].st] : [])]); near.forEach((k, n) => setTimeout(() => { if (!leg || n === 0) load(k); }, n * 250));
    if (want !== cur) begin(want);
  }
  /* a finger dragged sideways turns the head a little; let go and it swings back */
  const lk = { x: 0, y: 0, vx: 0, vy: 0, on: false, tx: 0, ty: 0 };
  function swing(dt) { for (const [p, v, t] of [['x', 'vx', 'tx'], ['y', 'vy', 'ty']]) { if (lk.on) { const n = lk[p] + (lk[t] - lk[p]) * Math.min(1, dt * 14); lk[v] = 0; lk[p] = n; } else if (reduce) { lk[p] *= Math.max(0, 1 - dt * 9); } else { lk[v] += (-46 * lk[p] - 9.2 * lk[v]) * dt; lk[p] += lk[v] * dt; } } }
  /* tilt of the phone, where the browser gives it without asking */
  let ox = 0, oy = 0, b0 = null, g0 = 0;
  if (!reduce && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') addEventListener('deviceorientation', e => {
    if (e.gamma == null || e.beta == null) return; const a = (screen.orientation?.angle || 0), g = a === 90 ? e.beta : a === 270 ? -e.beta : e.gamma, b = a === 90 ? -e.gamma : a === 270 ? e.gamma : e.beta;
    if (b0 === null || Math.abs(g - g0) > 60 || Math.abs(b - b0) > 60) { g0 = g; b0 = b; } g0 += (g - g0) * .006; b0 += (b - b0) * .006; ox = clamp((g - g0) / 16, -1, 1); oy = clamp((b - b0) / 18, -1, 1);
  });
  const V3 = () => new THREE.Vector3(), camP = V3(), camT = V3();
  function mix(a, b, e) { camP.set(lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)); camT.set(lerp(a[3], b[3], e), lerp(a[4], b[4], e), lerp(a[5], b[5], e)); cam.fov = lerp(a[6], b[6], e); }
  // stay square to the doorway until the camera is through it, then drift to an off-centre view
  function doorMix(car, room, q) { mix(car, room, q); if (room[2] < 0) camP.x = lerp(car[0], room[0], ss(.70, 1, q)); }
  const wobble = (s, a) => {
    const o = s.slice(), g = s[2] < -1.5 ? .55 : 1; if (!reduce) { o[0] += (Math.sin(time * .31) * .040 + Math.sin(time * .83 + 1) * .008) * a; o[1] += (Math.sin(time * .43) * .024 + Math.sin(time * 1.21) * .005) * a; o[2] += Math.sin(time * .23 + 2) * .045 * a * g; o[4] += Math.sin(time * .37 + .7) * .014 * a; }
    o[0] += sx * lerp(.30, .42, pf) * g * a; o[1] -= sy * .13 * g * a; return o;
  };
  /* arriving: the camera is still travelling as the doors open and comes to rest exactly on the shot */
  let rest = 99; const REST = 3.1, slide = (i, q) => { const o = wobble(pick(stops[i].shot), 1); if (reduce || q >= REST || stops[i].k) return o; const k = 1 - ss(0, 1, clamp(q / REST)), c = CRANE[idOf(stops[i].st)]; for (let n = 0; n < 7; n++) o[n] += c[n] * k * (n % 3 ? 1 : n < 6 ? lerp(.3, 1, pf) : 1); return o; };

  const TN = STATIONS.map(s => new THREE.Color(DATA[s.id].c)), tone = i => TN[Math.max(0, i)];
  function pose(dt) {
    let far = 0, near = 0, A = stops[cur].st, xa = 0, xb = 999, B = null, speed = 0, vis = 1;
    if (!leg) { rest += dt; const q = slide(cur, rest); mix(q, q, 0); near = 0; far = A < 0 ? 0 : 1; }
    else if (!leg.ride) { const e = ease(leg.t); rest += dt; mix(slide(leg.from, rest), slide(leg.to, rest), e); far = 1; }
    else {
      const t = leg.t, a = stops[leg.from], b = stops[leg.to], C = pick(CAR); A = a.st; B = b.st;
      const m = clamp((t - .27) / .46), e = m < .5 ? 4 * m * m * m : 1 - Math.pow(-2 * m + 2, 3) / 2; speed = (m > 0 && m < 1) ? 12 * Math.pow(Math.min(m, 1 - m), 2) / 3 : 0;
      xa = -leg.dir * RUN * e; xb = leg.dir * RUN * (1 - e);
      const o = v => v < 0; // the boarding platform is behind the train
      if (t < .5) { const k = ease(clamp(t / .25)); rest += dt; doorMix(C, slide(leg.from, rest), 1 - k); if (o(A)) near = 1 - ss(.17, .27, t); else far = 1 - ss(.15, .27, t); if (o(A)) near = Math.min(near, ss(0, .09, t)); }
      else { const k = ease(clamp((t - .75) / .25)); rest = Math.max(0, t - .80) * leg.dur; doorMix(C, slide(leg.to, rest), k); if (o(B)) near = Math.min(ss(.73, .83, t), 1 - ss(.91, 1, t)); else far = ss(.73, .85, t); }
      if (!reduce) { camP.y += Math.sin(time * 31) * .0035 * speed + Math.sin(time * 13) * .004 * speed; camP.x += Math.sin(time * 9) * .006 * speed; cam.rotation.z = 0; }
      { const gl = ss(.24, .42, t) * (1 - ss(.60, .76, t)), sd = Math.min(leg.from, leg.to) % 2 ? 1 : -1; camT.x += sd * lerp(1.75, 1.15, pf) * gl; camT.y -= .22 * gl; camP.x -= sd * lerp(.55, .75, pf) * gl; camP.y -= .12 * gl; cam.fov -= lerp(16, 8, pf) * gl; }
      vis = reduce ? Math.max(ss(.10, .0, t), ss(.90, 1, t)) : 1;
    }
    scroll += dt * speed * 46 * (leg ? leg.dir * Math.sign(leg.r || 1) : 1);
    if (leg && leg.ride && hold) scroll += dt * 46 * leg.dir;
    TU.s.value = scroll; TU.v.value = hold && leg ? 12 : speed * 12;
    N.fl.position.x = -far * .74; N.fr.position.x = far * .74; N.nl.position.x = -near * .74; N.nr.position.x = near * .74;
    const outside = A < 0 && (!leg || leg.t < .3) || (leg && leg.ride && B < 0 && leg.t > .7); N.ext.visible = outside; led.visible = paint.visible = outside; plat.visible = outside && tier > 0; if (outside) plat.tick(time); N.nl.visible = N.nr.visible = camP.z > 2.7 || near > 0 || outside;
    const sa = A >= 0 && live.get(A), sb = B != null && B >= 0 && live.get(B);
    for (const [i, e] of live) { if (!e.ready) continue; if (!e.cut) { e.cut = true; if (i === 1) { R.localClippingEnabled = true; e.g.getObjectByName('static')?.traverse(n => { if (n.isMesh) for (const q of [].concat(n.material)) { q.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), .0)]; q.needsUpdate = true; } }); } } const x = i === A ? xa : i === B ? xb : 999; e.x = x; const on = Math.abs(x) < HIDE; e.g.visible = on; e.g.position.x = x; if (on) { if (e.hero) { e.hero.visible = tier > 0; e.hero.tick(time); } const at = !leg && i === A; e.tick(time, dt, { on: at || (leg && !leg.ride), shot: stops[leg ? leg.to : cur].k || 0, cam, asp, since: at ? (e.s = (e.s || 0) + dt) : (e.s = leg && leg.ride ? 0 : e.s || 0) }); } }
    const lit = leg && leg.ride && leg.t > .30 && leg.t < .72 ? 'car' : leg && leg.ride && leg.t > .5 ? B : A; if (lit !== shown && lit != null) light(lit, dt > .002 && !reduce); if (LT) blend(dt > .002 ? Math.min(1, dt * 7) : 1);
    TU.a.value = A >= 0 ? xa : 999; TU.b.value = B != null && B >= 0 ? xb : 999; if (A < 0 && !leg) TU.a.value = 999;
    TU.c.value.set(STATIONS[Math.max(0, B != null && leg && leg.t > .5 ? B : A)].light.key);
    { const t = leg && leg.ride ? leg.t : 0, go = reduce || !t ? 0 : 1; SW.ss.value = scroll % 2600; SW.sv.value = TU.v.value; SW.sk.value = go * ss(.30, .42, t) * (1 - ss(.60, .72, t)) * .9; SW.sd.value = leg ? leg.dir : 1; SW.sA.value.copy(tone(A)); SW.sB.value.copy(tone(B == null ? A : B)); SW.sf.value = (leg ? leg.dir : 1) * lerp(16, -16, ss(.36, .66, t)); SW.sl.value = go * ss(.55, .70, t) * (1 - ss(.78, .90, t)) * .5; SW.sm.value = go * ss(.28, .40, t) * (1 - ss(.66, .82, t)); }
        car.g.visible = camP.z > -.25; glass.visible = lineMap.visible = car.g.visible; tunnel.visible = camP.z > -1.0;
    const key2 = (leg && leg.ride ? (leg.t > .5 ? leg.to : leg.from) + 'm' : cur + 's'); if (key2 !== mapState) { mapState = key2; const s = Math.max(0, leg && leg.ride ? stops[leg.t > .5 ? leg.to : leg.from].st : A); lineMap.redraw(s, leg && leg.ride ? Math.max(0, stops[leg.to].st) : s, !!leg); }
    // on a phone the card covers the bottom, so the picture is lifted
    const lift = (1 - pf) * .085 * (leg && leg.ride ? 0 : 1); const slideTo = A < 0 && !leg || leg && leg.ride ? 0 : pf * shift(stops[leg ? leg.to : cur]); if (dt < .002) { lifted = lift; slid = slideTo; } lifted += (lift - lifted) * Math.min(1, dt * 4); slid += (slideTo - slid) * Math.min(1, dt * 3);
    if (Math.abs(lk.x) + Math.abs(lk.y) > 1e-4) { const a = Math.sin(lk.x), c = Math.cos(lk.x), x = camT.x - camP.x, z = camT.z - camP.z; camT.x = camP.x + x * c - z * a; camT.z = camP.z + x * a + z * c; camT.y += lk.y * Math.hypot(x, z); }
    if (tall > 1) cam.fov = Math.atan(Math.tan(cam.fov * Math.PI / 360) * tall) * 360 / Math.PI;
    cam.position.copy(camP); cam.lookAt(camT); cam.setViewOffset(W, H, -W * slid, H * lifted, W, H);
    cam.updateMatrixWorld(); const acc = leg && leg.ride ? (speed - (pose.v || 0)) / Math.max(dt, .001) * .6 * leg.dir : 0; pose.v = speed;
    if (crew) { crew.g.visible = car.g.visible && vis > .02; if (crew.g.visible) { const lt = leg && leg.ride ? leg.t : 0; crew.tick(time, dt, cam, { acc: reduce ? 0 : clamp(acc, -1, 1), v: speed, near: leg && leg.ride ? ss(.66, .80, lt) : 1, to: stops[leg ? leg.to : cur].st, act: M_ACT.v, side: pf < .5 && leg && Math.min(leg.from, leg.to) % 2 === 0 ? -1 : 1 }); } }
    ui.fade(vis); look(dt, A, B, speed); return speed;
  }
  // how far the picture moves right to leave room for the words, stop by stop
  const shift = s => s.st === 0 && s.k ? -.085 : s.st === 4 && !s.k ? .05 : .082;
  let lifted = 0, slid = 0;
  /* what the lens needs to know: which place, how fast, how close */
  const FX = { id: 'door', k: 1, time: 0, speed: 0, dir: 1, close: 0, focus: 3, tier: 2 }, idOf = i => i < 0 ? 'door' : STATIONS[i].id;
  function look(dt, A, B, speed) {
    const snap = dt < .002, r = leg && leg.ride; FX.id = r && leg.t > .26 && leg.t < .70 ? 'car' : idOf(r && leg.t > .5 ? B : A); FX.k = snap ? 1 : Math.min(1, dt * 3.2);
    const s = stops[leg ? (leg.t > .5 ? leg.to : leg.from) : cur], want = !r && s.st >= 0 && s.k > 0 ? 1 : 0; closeK = snap ? want : closeK + (want - closeK) * Math.min(1, dt * 2.2); FX.close = r ? 0 : closeK;
    FX.focus = camP.distanceTo(camT); FX.time = time; FX.speed = reduce ? 0 : ss(.25, .95, speed); FX.dir = leg ? leg.dir : 1; FX.tier = tier;
  }
  const clipP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), CLIP = [clipP], NOCLIP = [], hidden = [], MT = new THREE.Vector3();
  function reflect() {
    // flip the world under y=0: same camera, scene scaled by -1 in y
    floors.forEach(m => { m.visible = false; }); const vis = hidden; vis.length = 0; scene.traverse(o => { if (o.userData.nomirror && o.visible) { o.visible = false; vis.push(o); } });
    mcam.copy(cam); mcam.matrixAutoUpdate = false; mcam.position.set(cam.position.x, -cam.position.y, cam.position.z);
    const tgt = MT.copy(camT); tgt.y *= -1; mcam.up.set(0, 1, 0); mcam.lookAt(tgt); mcam.updateMatrix(); mcam.updateMatrixWorld(true); mcam.projectionMatrix.copy(cam.projectionMatrix);
    // matching view offset, mirrored
    mcam.setViewOffset(W, H, -W * slid, -H * lifted, W, H); R.clippingPlanes = CLIP; R.setRenderTarget(mirror); R.clear(); R.render(scene, mcam); R.setRenderTarget(null); R.clippingPlanes = NOCLIP; floors.forEach(m => { m.visible = true; }); vis.forEach(o => { o.visible = true; });
  }
  let last = 0, slow = 0, fastN = 0, frames = 0, acc = 0;
  function frame(now) {
    const raw = Math.min(.25, (now - last) / 1000 || .016); last = now; const dt = Math.min(raw, .05); if (!reduce) time += dt;
    step(dt); 
    // quality follows the phone it is on
    if (!window.__noauto && !document.hidden && raw < .2) { acc += raw; frames++; if (acc > 1.2) { const f = acc / frames; acc = frames = 0; if (f > 1 / 42) { slow++; fastN = 0; } else slow = 0; if (slow >= 2 && tier >= 0) { slow = 0; if (pr > 1.5) pr = 1.5; else if (tier === 2) tier = 1; else if (pr > 1.1) pr = 1.1; else if (tier === 1) tier = 0; else if (pr > .8) pr = .8; size(); } } }
    requestAnimationFrame(frame);
  }
  const KC = new THREE.Color(), KR = new THREE.Color(), KK = new THREE.Color();
  function step(dt) {
    { const k = Math.min(1, dt * 3.2); sx += (clamp(px + ox, -1, 1) - sx) * k; sy += (clamp(py + oy, -1, 1) - sy) * k; } swing(dt);
    if (leg) {
      const s = leg.sign ?? 1, rush = want !== leg.to && s > 0 ? 1.9 : 1; leg.r += (s * rush - leg.r) * Math.min(1, dt * 9);
      const B = stops[leg.to].st, ok = !leg.ride || B < 0 || (live.get(B) && live.get(B).ready);
      let nt = leg.t + leg.r * dt / leg.dur; hold = 0; if (leg.ride && !ok && nt > .5) { nt = .5; hold = 1; load(B); }
      if (reduce) nt = leg.t + s * dt / .9; leg.t = clamp(nt); if (leg.t >= 1 && s > 0) arrive(leg.to); else if (leg.t <= 0 && s < 0) arrive(leg.from);
    }
    pose(dt); R.info.reset(); if (tier > 0 && RU.k.value > 0 && (camP.z < 3 || stops[cur].st < 0)) reflect();
    if (SW.sk.value + SW.sl.value + SW.sm.value > .01) { // the same light on the people, only for this frame
      const k = swJS(.8), a = back.intensity, b = key.intensity; KC.copy(back.color); KR.copy(rim.value); KK.copy(key.color); const c = SW.sl.value > .4 || (.8 - SW.sf.value) * SW.sd.value > 0 ? SW.sB.value : SW.sA.value; back.color.lerp(c, Math.min(1, k * 1.2)); rim.value.lerp(c, Math.min(1, k)); key.color.lerp(c, k * .45); back.intensity = a + k * 3; const h = hemi.intensity, dk = 1 - SW.sm.value * .52; hemi.intensity = h * dk; key.intensity = b * dk; fx.render(scene, cam, FX); hemi.intensity = h; back.intensity = a; key.intensity = b; back.color.copy(KC); rim.value.copy(KR); key.color.copy(KK);
    } else fx.render(scene, cam, FX);
  }

  /* ---- one gesture, one stop ---- */
  let wheel = 0, lock = 0, took = -1e4, lastW = 0, lastD = 0;
  addEventListener('wheel', e => { if (ui.open()) return; e.preventDefault(); const n = e.timeStamp, d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (n - lastW > 180 && !(n - took < 1500 && Math.abs(d) < lastD)) { wheel = 0; lock = 0; } const surge = Math.abs(d) > lastD * 1.8 && Math.abs(d) > 40 && n - lock > 650; lastW = n; lastD = Math.abs(d); if ((lock && !surge) || n - took < 600 || (leg && want !== leg.to)) return; wheel += d; if (Math.abs(wheel) > 28 || surge) { go(want + Math.sign(d)); wheel = 0; lock = took = n; } }, { passive: false });
  /* a tap: the nearest thing that wants one answers it */
  const TP = new THREE.Vector3();
  const taps = () => { if (leg && leg.ride) return car.g.visible && crew?.tap || []; const e = live.get(stops[cur].st); return e && e.ready && e.o.tap || (cur === 0 && crew?.tap) || []; };
  function tap(x, y) {
    let best = null, bs = 1; const f = cam.projectionMatrix.elements[5] * H / 2;
    for (const t of taps()) {
      let on = !!t.o; for (let o = t.o; o; o = o.parent) if (!o.visible) on = false; if (!on) continue;
      t.o.getWorldPosition(TP); TP.y += t.y || 0; const d = TP.applyMatrix4(cam.matrixWorldInverse).z; if (d > -.05) continue;
      TP.applyMatrix4(cam.projectionMatrix); const s = Math.hypot((TP.x * .5 + .5) * W - x, (.5 - TP.y * .5) * H - y) / Math.max(24, (t.r || .3) * f / -d + 10); if (s < bs) { bs = s; best = t; }
    }
    ui.tapped(x, y, !!best); if (best) { try { best.f(); } catch (e) { console.warn(e); } } else if (cur === 0 && !leg) go(1); return !!best;
  }
  let td = null;
  addEventListener('pointerdown', e => { if (ui.open() || e.isPrimary === false || e.target.closest('button')) return; td = { x: e.clientX, y: e.clientY, id: e.pointerId, done: false, t: e.timeStamp }; audio.wake(); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) { px = e.clientX / W * 2 - 1; py = e.clientY / H * 2 - 1; } if (!td || td.id !== e.pointerId || td.done) return; const dx = e.clientX - td.x, dy = e.clientY - td.y, far = Math.min(56, H * .08);
    if (Math.abs(dy) >= Math.abs(dx) && Math.abs(dy) > far) { td.done = true; lk.on = false; go(want - Math.sign(dy)); return; } // up or down: one stop
    if (Math.hypot(dx, dy) > 8) td.moved = lk.on = true; lk.tx = lerp(.36, .20, pf) * Math.tanh(-dx / (W * .55)); lk.ty = .035 * Math.tanh(dy / 90); }); // sideways: look around
  const end = e => { if (!td || td.id !== e.pointerId) return; if (!td.done && e.type === 'pointerup' && td.moved && e.timeStamp - td.t < 340 && Math.abs(e.clientX - td.x) > 46) { td.done = true; go(want - Math.sign(e.clientX - td.x)); } /* a quick flick sideways rides too */ lk.on = false; if (!td.done && !td.moved && e.type === 'pointerup' && Math.hypot(e.clientX - td.x, e.clientY - td.y) < 8 && !e.target.closest('a,button,dialog')) tap(e.clientX, e.clientY); if (td.done) eat = e.timeStamp; td = null; if (e.pointerType !== 'mouse') px = py = 0; };
  let eat = -1e4; addEventListener('click', e => { if (e.timeStamp - eat < 350 && e.target.closest('a')) { e.preventDefault(); e.stopPropagation(); } }, true); addEventListener('dragstart', e => e.preventDefault());
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  addEventListener('keydown', e => { if (ui.open()) return; const k = e.key; if (e.target.closest('a,button') && (k === ' ' || k === 'Enter')) return; const m = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[k]; if (m) { e.preventDefault(); go(want + m); } if (k === 'Home') go(0); if (k === 'End') go(stops.length - 1); });
  addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 250));
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ui.lost(); });

  size(); light(0); await load(0); ui.progress(.96);
  const first = stops.findIndex(s => s.st >= 0 && '#' + STATIONS[s.st].id === location.hash); if (first > 0) { await load(stops[first].st); cur = want = first; }
  R.compile(scene, cam); step(.016); leg = { from: cur, to: cur, ride: false }; arrive(cur); rest = -.9; ui.ready();
  const api = { act: M_ACT, go, next: d => go(want + d), stopOf: id => stops.findIndex(s => s.st >= 0 && STATIONS[s.st].id === id), get cur() { return cur; }, get want() { return want; }, get leg() { return leg; }, stops, live, load, step, R, scene, cam, set(i, t = 0) { time = t; cur = want = i; leg = null; rest = 99; ui.arrive(i, stops[i].st, STATIONS, stops); }, at(l, t) { leg = { dir: Math.sign(l[1] - l[0]), r: 0, sign: 1, dur: 4, ...{ from: l[0], to: l[1], t } }; leg.ride = ride(leg); leg.r = 0; cur = l[0]; want = l[1]; }, tap, taps, rest(v) { rest = v; }, lk, freeze(v) { frozen = v; }, fx, tier(v) { tier = v; size(); }, info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, tier, pr }) };
  let frozen = !!window.__frozen; window.__m = api; if (!frozen) requestAnimationFrame(frame); return api;
}
const CARL = { sky: '#fff6e4', ground: '#8f8a72', hemi: 1.7, key: '#fff0d4', kp: 1.7, kd: [1, 5, 3.5], back: '#9fc0ff', bp: 1.1, bd: [-1, 2.5, -4], rim: '#fff0d8', gloss: .45 };
const SEAT = [.483, .179, 0];
const DOOR = { l: [0, 1.75, 9.4, 0, 1.75, 3, 42], p: [-.08, 1.7, 9.8, -.08, 1.78, 3, 55] };
