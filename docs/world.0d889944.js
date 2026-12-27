// Line U9: a night metro line in real time. Each project is a station with its own art.
// Original scene, built from code: no models, images or textures from anywhere else.
import * as THREE from './vendor/three/three.module.min.js';

const D = document, root = D.documentElement;
const qs = new URLSearchParams(location.search);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reduce && !qs.has('flat')) { try { boot(); } catch (e) { console.warn('3D off:', e); root.classList.remove('gl'); } }

function boot() {
  const canvas = D.getElementById('world');
  const coarse = matchMedia('(pointer:coarse)').matches;
  const LOW = coarse || Math.min(screen.width, screen.height) < 700 || (navigator.hardwareConcurrency || 4) <= 4 || qs.has('low');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, powerPreference: 'high-performance', alpha: false }); }
  catch (e) { return; }
  THREE.ColorManagement.enabled = false;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  let dpr = Math.min(devicePixelRatio || 1, LOW ? 1.5 : 2);
  renderer.setPixelRatio(dpr);

  const BG = new THREE.Color('#060b1d');
  renderer.setClearColor(BG, 1);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(BG, 0.032);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 400);
  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x0b1430, 1.4));
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.6); sun.position.set(4, 8, 6); scene.add(sun);

  const G = { uTime: { value: 0 }, uFog: { value: BG }, uFogD: { value: 0.032 }, uPx: { value: 400 } };
  const COLORS = ['#ef5b43', '#6fe3b4', '#f7ecd4', '#e9c46a', '#9b8cff', '#ff9a3c', '#3ddc97', '#ec8ac0', '#f2b33d'];
  const col = (h) => new THREE.Color(h);
  const rnd = mulberry(9);

  // ---------- the line ----------
  const ctrl = [];
  for (let k = 0; k <= 13; k++) ctrl.push(new THREE.Vector3(Math.sin(k * 0.8) * 7 * Math.min(1, k * 0.5), Math.sin(k * 0.5 + 1) * 1.4, -k * 15));
  const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal');
  const L = curve.getLength();
  const Y = new THREE.Vector3(0, 1, 0);
  const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _s = new THREE.Vector3();
  function frame(s) { const u = THREE.MathUtils.clamp(s / L, 0, 1); curve.getPointAt(u, _p); curve.getTangentAt(u, _t); _s.crossVectors(_t, Y).normalize(); return { p: _p.clone(), t: _t.clone(), side: _s.clone() }; }
  function trackPos(s, up, side) { const f = frame(s); return f.p.addScaledVector(Y, up).addScaledVector(f.side, side); }

  const GLSL_FOG = 'uniform vec3 uFog; uniform float uFogD; float fogF(float d){ return 1.0 - exp(-uFogD*uFogD*d*d); }';
  function lineMat(color, alpha, width) {
    return new THREE.ShaderMaterial({
      uniforms: { uTime: G.uTime, uFog: G.uFog, uFogD: G.uFogD, uCol: { value: col(color) }, uA: { value: alpha }, uSpeed: { value: 1 } },
      vertexShader: 'varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vD=-mv.z; gl_Position=projectionMatrix*mv; }',
      fragmentShader: GLSL_FOG + ' uniform vec3 uCol; uniform float uA; uniform float uTime; uniform float uSpeed; varying vec2 vUv; varying float vD;' +
        'void main(){ float x=vUv.x*' + (L / 9).toFixed(1) + '; float p=0.0; for(int i=0;i<3;i++){ float f=fract(x*0.5 - uTime*0.35*uSpeed - float(i)*0.37); p+=smoothstep(0.92,1.0,f)*0.9; }' +
        ' float e=1.0-abs(vUv.y-0.5)*2.0; vec3 c=uCol*(0.55+p*1.4)+vec3(p*0.35); float a=uA*' + (width > 0.1 ? 'e*e' : '1.0') + '*(0.7+p); gl_FragColor=vec4(c, a*(1.0-fogF(vD))*smoothstep(0.6,5.0,vD)); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
  }
  const tubeMat = lineMat('#f2b33d', 1, 0.04), glowMat = lineMat('#f2b33d', 0.26, 0.3);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, LOW ? 500 : 900, 0.045, 6), tubeMat));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, LOW ? 300 : 500, 0.2, 8), glowMat));
  const mapMat = lineMat('#f2b33d', 0, 0.3); const mapTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.9, 8), mapMat); mapTube.visible = false; scene.add(mapTube);
  // rails and sleepers
  {
    const n = Math.floor(L / 0.7), a = [], b = [], sl = [];
    for (let i = 0; i <= n; i++) { const s = i / n * L, f = frame(s); a.push(...f.p.clone().addScaledVector(f.side, -0.26).addScaledVector(Y, -0.12).toArray()); b.push(...f.p.clone().addScaledVector(f.side, 0.26).addScaledVector(Y, -0.12).toArray()); sl.push(...f.p.clone().addScaledVector(Y, -0.16).toArray()); }
    const rm = new THREE.LineBasicMaterial({ color: 0x8b93a6, transparent: true, opacity: 0.35, fog: true });
    for (const arr of [a, b]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); scene.add(new THREE.Line(g, rm)); }
    scene.add(points(sl, null, 0.09, '#8b93a6', 0.45));
  }
  // ground grid
  {
    const g = new THREE.PlaneGeometry(600, 600); g.rotateX(-Math.PI / 2);
    const m = new THREE.ShaderMaterial({
      uniforms: { uFog: G.uFog, uFogD: G.uFogD },
      vertexShader: 'varying vec3 vW; varying float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv; }',
      fragmentShader: GLSL_FOG + ' varying vec3 vW; varying float vD; void main(){ vec2 g=abs(fract(vW.xz/3.0-0.5)-0.5)/fwidth(vW.xz/3.0); float l=1.0-min(min(g.x,g.y),1.0); vec3 c=vec3(0.15,0.25,0.45)*l; gl_FragColor=vec4(c, l*0.55*(1.0-fogF(vD*1.15))); }',
      transparent: true, depthWrite: false
    });
    const mesh = new THREE.Mesh(g, m); mesh.position.set(0, -3.2, -L / 2); scene.add(mesh);
  }
  // dust and far stars
  {
    const n = LOW ? 900 : 2200, pos = [], c = [];
    const pal = ['#f7ecd4', '#f2b33d', '#2f9ea6', '#8b93a6', '#6f8cff'];
    for (let i = 0; i < n; i++) { const s = rnd() * (L + 40) - 20, f = frame(Math.max(0, Math.min(L, s))); const r = 3 + Math.pow(rnd(), 0.7) * 34, a = rnd() * Math.PI * 2; pos.push(f.p.x + Math.cos(a) * r, f.p.y + Math.sin(a) * r * 0.6 + 4, f.p.z + (rnd() - 0.5) * 8); c.push(...col(pal[i % 5]).toArray()); }
    const dust = points(pos, c, 0.14, null, 0.75, 'pos.y += sin(uTime*0.25 + pos.x*0.7)*0.25; pos.x += cos(uTime*0.18 + pos.z*0.3)*0.2;');
    scene.add(dust);
  }

  // ---------- trains: light running the whole line ----------
  const TRAINS = 3, CARS = 26;
  const trainPos = new Float32Array(TRAINS * CARS * 3), trainCol = [];
  for (let i = 0; i < TRAINS * CARS; i++) { const k = (i % CARS) / CARS; trainCol.push(...col('#fff1cf').lerp(col('#f2b33d'), k).multiplyScalar(1.2 - k).toArray()); }
  const train = points(trainPos, trainCol, 0.32, null, 1);
  train.frustumCulled = false; scene.add(train);
  function updateTrains(t, speed) {
    const a = train.geometry.attributes.position;
    for (let j = 0; j < TRAINS; j++) {
      const head = ((t * (6 + speed * 30) + j * L / TRAINS) % L);
      for (let i = 0; i < CARS; i++) { const s = (head - i * 0.22 + L) % L; const f = frame(s); a.setXYZ(j * CARS + i, f.p.x, f.p.y + 0.02, f.p.z); }
    }
    a.needsUpdate = true;
  }

  // ---------- helpers ----------
  function points(pos, colors, size, flat, alpha, move) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', pos instanceof Float32Array ? new THREE.BufferAttribute(pos, 3) : new THREE.Float32BufferAttribute(pos, 3));
    if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: G.uTime, uFog: G.uFog, uFogD: G.uFogD, uPx: G.uPx, uSize: { value: size }, uCol: { value: col(flat || '#ffffff') }, uA: { value: alpha }, uFade: { value: 1 } },
      vertexShader: 'uniform float uTime; uniform float uPx; uniform float uSize; varying vec3 vC; varying float vD; ' + (colors ? 'attribute vec3 color;' : '') +
        'void main(){ vec3 pos=position; ' + (move || '') + ' vC=' + (colors ? 'color' : 'vec3(1.0)') + '; vec4 mv=modelViewMatrix*vec4(pos,1.0); vD=-mv.z; gl_PointSize=clamp(uSize*uPx/max(vD,0.1),1.0,48.0); gl_Position=projectionMatrix*mv; }',
      fragmentShader: GLSL_FOG + ' uniform vec3 uCol; uniform float uA; uniform float uFade; varying vec3 vC; varying float vD; void main(){ float r=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.05,r); gl_FragColor=vec4(vC*uCol, a*a*uA*uFade*(1.0-fogF(vD))); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    return new THREE.Points(g, m);
  }
  const haloTex = (() => { const c = D.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  function halo(color, scale, op) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: col(color), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: true })); s.scale.setScalar(scale); return s; }
  function label(text, font, color, w, h, rtl) {
    const c = D.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.font = font; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; if (rtl) x.direction = 'rtl'; x.fillText(text, w / 2, h / 2 + 4);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: true })); s.scale.set(w / h, 1, 1); return s;
  }
  function basic(color, op, add) { return new THREE.MeshBasicMaterial({ color: col(color), transparent: op < 1, opacity: op, depthWrite: !add, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: true, side: THREE.DoubleSide }); }
  function fadeables(group) { const list = []; group.traverse((o) => { if (o.material) list.push([o.material, o.material.uniforms ? o.material.uniforms.uFade ? 'u' : 'skip' : 'op', o.material.opacity]); }); return list; }

  { const far = halo('#f2b33d', 120, 0.10); far.position.copy(trackPos(L, 8, 0)).add(new THREE.Vector3(0, 0, -40)); scene.add(far); const far2 = halo('#2f9ea6', 160, 0.08); far2.position.copy(trackPos(L * 0.4, 30, -30)).add(new THREE.Vector3(-30, 0, -30)); scene.add(far2); }
  // ---------- the nine stations ----------
  const S0 = 22, GAP = (L - S0 - 14) / 8;
  const stations = [];
  const ARTS = [radio, vi, chess, legal, nova, kino, pulse, texture, traffic];
  const fontsReady = (D.fonts && D.fonts.load) ? Promise.all([D.fonts.load('900 64px Disp'), D.fonts.load('700 40px Ar')]).catch(() => 0) : Promise.resolve();
  fontsReady.then(() => {
    for (let i = 0; i < 9; i++) {
      const s = S0 + i * GAP, f = frame(s), c = COLORS[i];
      const g = new THREE.Group(); g.position.copy(f.p).addScaledVector(Y, 1.1); g.lookAt(g.position.clone().add(f.t)); scene.add(g);
      const ring = new THREE.Mesh(i === 8 ? dashedRing(1.62) : new THREE.TorusGeometry(1.62, 0.028, 8, 128), basic(c, 0.95, true));
      g.add(ring);
      const h = halo(c, 7.5, 0.16); h.position.z = -0.4; g.add(h);
      const num = label(String(i + 1).padStart(2, '0'), '900 76px Disp', c, 192, 96); num.scale.multiplyScalar(0.42); num.position.set(0, 1.95, 0); g.add(num);
      const art = ARTS[i](c); art.group.position.copy(g.position); scene.add(art.group);
      stations.push({ s, g, ring, h, art, flash: 0, fade: fadeables(art.group) });
    }
    layout(); ready = true; root.classList.add('gl-ready');
  });
  function dashedRing(r) {
    const geos = []; for (let k = 0; k < 18; k++) { const t = new THREE.TorusGeometry(r, 0.028, 6, 10, Math.PI * 2 / 18 * 0.55); t.rotateZ(k * Math.PI * 2 / 18); geos.push(t); }
    return mergeGeos(geos);
  }
  function mergeGeos(geos) { const pos = []; const idx = []; let off = 0; for (const g of geos) { const p = g.attributes.position.array; pos.push(...p); const ix = g.index.array; for (const v of ix) idx.push(v + off); off += p.length / 3; } const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setIndex(idx); return m; }

  // 01 RADIOHEAD: a dial of sound rings that breathe like a visualizer
  function radio(c) {
    const group = new THREE.Group(), R = 9, N = LOW ? 120 : 180, pos = [], cl = [], ang = [], ring = [];
    for (let r = 0; r < R; r++) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; pos.push(0, 0, 0); ang.push(a); ring.push(r); cl.push(...col('#f7ecd4').lerp(col(c), r / (R - 1)).toArray()); }
    const p = points(pos, cl, 0.05, null, 0.95, 'float a=aAng, r=aRing; float w=sin(a*(3.0+r)+uTime*(1.2+r*0.17))*0.05+sin(a*7.0-uTime*2.3+r)*0.035+sin(a*2.0+uTime*0.7)*0.03; float rad=0.32+r*0.12+w*(0.6+r*0.12)*uLevel; pos=vec3(cos(a)*rad, sin(a)*rad, sin(a*3.0+uTime+r)*0.05);');
    p.geometry.setAttribute('aAng', new THREE.Float32BufferAttribute(ang, 1)); p.geometry.setAttribute('aRing', new THREE.Float32BufferAttribute(ring, 1));
    p.material.vertexShader = 'attribute float aAng; attribute float aRing; uniform float uLevel;' + p.material.vertexShader; p.material.uniforms.uLevel = { value: 1 };
    p.frustumCulled = false; group.add(p);
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.2, 48), basic('#f7ecd4', 0.9, true)); group.add(core);
    group.add(halo(c, 3.2, 0.25));
    return { group, update(t) { p.material.uniforms.uLevel.value = 1 + SOUND.level * 2.5; group.rotation.z = t * 0.05; core.scale.setScalar(1 + Math.sin(t * 2.2) * 0.08 + SOUND.level); } };
  }
  // 02 VI: a voice knot that pulses in syllables
  function vi(c) {
    const group = new THREE.Group();
    const k = new THREE.TorusKnotGeometry(0.72, 0.2, LOW ? 150 : 240, LOW ? 7 : 10, 2, 3);
    const src = k.attributes.position.array, nrm = k.attributes.normal.array, cl = [];
    for (let i = 0; i < src.length; i += 3) cl.push(...col('#2f9ea6').lerp(col(c), (src[i + 1] + 0.95) / 1.9).toArray());
    const p = points(Array.from(src), cl, 0.045, null, 0.9, 'float talk=uTalk; float n=sin(pos.x*5.0+uTime*3.0)*sin(pos.y*4.0-uTime*2.3)*sin(pos.z*3.0+uTime*1.7); pos+=aN*n*0.12*talk;');
    p.geometry.setAttribute('aN', new THREE.Float32BufferAttribute(Array.from(nrm), 3));
    p.material.vertexShader = 'attribute vec3 aN; uniform float uTalk;' + p.material.vertexShader; p.material.uniforms.uTalk = { value: 1 };
    group.add(p);
    const ar = label('فاي', '700 64px Ar', '#f7ecd4', 256, 110, true); ar.scale.multiplyScalar(0.55); ar.position.set(0, -1.15, 0.2); group.add(ar);
    group.add(halo(c, 3, 0.18));
    return { group, update(t) { const syl = Math.abs(Math.sin(t * 7.0)) * (Math.sin(t * 1.3) > -0.2 ? 1 : 0.15); p.material.uniforms.uTalk.value = 0.4 + syl * 1.4; p.rotation.y = t * 0.25; p.rotation.x = Math.sin(t * 0.3) * 0.3; } };
  }
  // 03 Checkmate: a board being read, with threat lines
  function chess(c) {
    const group = new THREE.Group(), board = new THREE.Group(); group.add(board);
    const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.05, 0.2), new THREE.MeshLambertMaterial({ fog: true }), 64);
    const m4 = new THREE.Matrix4(), cc = new THREE.Color();
    for (let i = 0; i < 64; i++) { const x = i % 8, z = (i / 8) | 0; m4.makeTranslation((x - 3.5) * 0.205, 0, (z - 3.5) * 0.205); tiles.setMatrixAt(i, m4); tiles.setColorAt(i, cc.set((x + z) % 2 ? '#1b2546' : '#efe3c8')); }
    board.add(tiles);
    // a quiet middlegame, made up for the picture: [file, rank, height, white?]
    const P = [[4, 0, 0.36, 0], [3, 0, 0.32, 0], [6, 2, 0.22, 0], [2, 3, 0.24, 0], [5, 4, 0.2, 1], [4, 6, 0.36, 1], [3, 7, 0.32, 1], [1, 6, 0.18, 1], [6, 6, 0.18, 1], [2, 5, 0.26, 1], [0, 1, 0.18, 0], [7, 1, 0.18, 0]];
    const pieces = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.075, 1, 18), new THREE.MeshLambertMaterial({ fog: true }), P.length);
    P.forEach(([x, z, h, w], i) => { m4.makeScale(1, h, 1).setPosition((x - 3.5) * 0.205, 0.025 + h / 2, (z - 3.5) * 0.205); pieces.setMatrixAt(i, m4); pieces.setColorAt(i, cc.set(w ? '#f7ecd4' : '#38457a')); });
    board.add(pieces);
    const sq = (x, z, h) => new THREE.Vector3((x - 3.5) * 0.205, h, (z - 3.5) * 0.205);
    const threats = [[sq(5, 4, 0.3), sq(6, 2, 0.3), '#ef4444'], [sq(5, 4, 0.3), sq(3, 0, 0.3), '#ef4444'], [sq(2, 5, 0.3), sq(2, 3, 0.3), '#06b6d4']];
    const lines = threats.map(([a, b, cl]) => { const g = new THREE.BufferGeometry().setFromPoints([a, a.clone().lerp(b, 0.5).setY(0.75), b].length ? new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).setY(0.8), b).getPoints(24) : []); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col(cl), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false })); board.add(l); return l; });
    const scan = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.06), basic('#7ee0ff', 0.55, true)); scan.rotation.x = -Math.PI / 2; scan.position.y = 0.06; board.add(scan);
    const scanHalo = halo('#7ee0ff', 0.9, 0.3); board.add(scanHalo);
    board.rotation.x = 0.95; board.position.y = -0.1;
    return { group, update(t) { board.rotation.z = Math.sin(t * 0.4) * 0.12; board.rotation.y = Math.sin(t * 0.25) * 0.25; const z = ((t * 0.45) % 1.4 - 0.7) * 1.25; scan.position.z = z; scanHalo.position.set(0, 0.1, z); lines.forEach((l, i) => { l.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.2 - i * 1.3)); }); } };
  }
  // 04 Legal Advisor: a fanned book with one cited page
  function legal(c) {
    const group = new THREE.Group(), N = 26, pages = [];
    const pg = new THREE.PlaneGeometry(0.56, 0.8); pg.translate(0, 0.46, 0);
    const lines = (() => { const cv = D.createElement('canvas'); cv.width = 128; cv.height = 180; const x = cv.getContext('2d'); x.fillStyle = '#f4ead2'; x.fillRect(0, 0, 128, 180); x.fillStyle = 'rgba(12,23,55,.28)'; for (let y = 22; y < 165; y += 11) x.fillRect(16, y, 96 - ((y * 7) % 30), 3); return new THREE.CanvasTexture(cv); })();
    for (let i = 0; i < N; i++) { const hot = i === 17; const m = new THREE.MeshBasicMaterial({ map: lines, color: hot ? col('#ffd98a') : col('#cfd4e6').lerp(col('#f7ecd4'), i / N), transparent: true, opacity: hot ? 1 : 0.55, side: THREE.DoubleSide, fog: true, depthWrite: false }); const p = new THREE.Mesh(pg, m); group.add(p); pages.push(p); }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.4, 6), basic(c, 0.9, true)); beam.rotation.z = Math.PI / 2; group.add(beam);
    const tags = [['كتاب', 0.55], ['مادة', 0], ['صفحة', -0.55]].map(([w, y]) => { const s = label(w, '700 54px Ar', c, 220, 90, true); s.scale.multiplyScalar(0.3); s.position.set(1.45, y, 0.1); group.add(s); return s; });
    group.add(halo(c, 2.8, 0.15));
    return { group, update(t) { const open = 0.9 + Math.sin(t * 0.6) * 0.12; pages.forEach((p, i) => { const k = i / (N - 1); p.rotation.z = open * 1.15 - k * open * 2.3; p.position.set(-0.25, -0.55, -i * 0.004); }); const hp = pages[17]; beam.position.set(0.75, 0.1, 0.15); beam.scale.y = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.0)); tags.forEach((s, i) => { s.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.6 - i * 0.9)); }); hp.material.opacity = 0.8 + 0.2 * Math.sin(t * 3); } };
  }
  // 05 Nova: image points and text points meet in one space
  function nova(c) {
    const group = new THREE.Group(), n = LOW ? 900 : 1600, A = [], B = [], cl = [], side = [];
    for (let i = 0; i < n; i++) {
      const img = i % 2 === 0; side.push(img ? 0 : 1);
      if (img) { const gx = (rnd() - 0.5) * 1.3, gy = (rnd() - 0.5) * 1.0; A.push(gx - 1.25, gy, (rnd() - 0.5) * 0.1); }
      else { const row = (rnd() * 7) | 0, x = rnd() * 1.3; A.push(x + 0.45 - (((x * 9) | 0) % 3 === 0 ? 0.05 : 0), 0.45 - row * 0.15, (rnd() - 0.5) * 0.05); }
      const u = rnd() * Math.PI * 2, v = Math.acos(2 * rnd() - 1), r = 0.2 + Math.pow(rnd(), 1.4) * 0.95; B.push(Math.sin(v) * Math.cos(u) * r, Math.cos(v) * r, Math.sin(v) * Math.sin(u) * r);
      cl.push(...col(img ? c : '#7fd8ff').toArray());
    }
    const p = points(A, cl, 0.06, null, 1.0, 'float k=smoothstep(0.0,1.0,uMerge); k=k*k*(3.0-2.0*k); pos=mix(position, aB, k); pos.y+=sin(uTime*1.5+aB.x*9.0)*0.02;');
    p.geometry.setAttribute('aB', new THREE.Float32BufferAttribute(B, 3));
    p.material.vertexShader = 'attribute vec3 aB; uniform float uMerge;' + p.material.vertexShader; p.material.uniforms.uMerge = { value: 0 };
    p.frustumCulled = false; group.add(p);
    const q = halo('#ffffff', 0.9, 0.9); group.add(q); group.add(halo(c, 3, 0.16));
    return { group, update(t) { const ph = (t * 0.12) % 1; p.material.uniforms.uMerge.value = ph < 0.4 ? ph / 0.4 : ph < 0.7 ? 1 : 1 - (ph - 0.7) / 0.3; q.material.opacity = p.material.uniforms.uMerge.value; p.rotation.y = Math.sin(t * 0.3) * 0.35; } };
  }
  // 06 KINO: a film strip circling a projector beam
  function kino(c) {
    const group = new THREE.Group(), N = 16;
    const fm = new THREE.ShaderMaterial({
      uniforms: { uFog: G.uFog, uFogD: G.uFogD, uTime: G.uTime, uFade: { value: 1 } },
      vertexShader: 'attribute vec3 aC; varying vec2 vUv; varying vec3 vC; varying float vD; void main(){ vUv=uv; vC=aC; vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.0); vD=-mv.z; gl_Position=projectionMatrix*mv; }',
      fragmentShader: GLSL_FOG + ' uniform float uTime; uniform float uFade; varying vec2 vUv; varying vec3 vC; varying float vD; void main(){ vec2 u=vUv; float border=step(0.12,u.y)*step(u.y,0.88)*step(0.06,u.x)*step(u.x,0.94); vec2 h=vec2(fract(u.x*6.0),u.y); float hole=step(abs(h.x-0.5),0.18)*(step(abs(u.y-0.05),0.025)+step(abs(u.y-0.95),0.025)); vec3 pic=mix(vC, vC.zxy*0.6+0.1, smoothstep(0.1,0.9,u.y+0.15*sin(u.x*6.0+uTime))); pic*=0.75+0.25*sin(u.x*20.0+uTime*0.5)*0.2+0.25; vec3 col=mix(vec3(0.04,0.05,0.09), pic, border); col=mix(col, vec3(0.9,0.85,0.7), hole); gl_FragColor=vec4(col*(1.0-fogF(vD))+uFog*fogF(vD), uFade); }',
      side: THREE.DoubleSide, transparent: true
    });
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.5, 0.38), fm, N);
    const ac = [], pal = ['#ff9a3c', '#d94f8a', '#2f9ea6', '#f2b33d', '#6f5bd8', '#ef5b43'];
    for (let i = 0; i < N; i++) ac.push(...col(pal[i % pal.length]).toArray());
    im.geometry.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(ac), 3));
    group.add(im);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 40, 1, true), new THREE.ShaderMaterial({
      uniforms: { uC: { value: col(c) }, uFade: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uC; uniform float uFade; varying vec2 vUv; void main(){ gl_FragColor=vec4(uC, pow(vUv.y,1.6)*0.32*uFade); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    }));
    cone.rotation.x = -Math.PI / 2; cone.position.z = -0.6; group.add(cone);
    group.add(halo(c, 1.4, 0.9));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    return { group, update(t) { for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + t * 0.25; v.set(Math.cos(a) * 1.15, Math.sin(a * 2 + t) * 0.12, Math.sin(a) * 0.55); e.set(0, -a + Math.PI / 2, 0); q.setFromEuler(e); m4.compose(v, q, one); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; group.rotation.x = 0.25; } };
  }
  // 07 PULSE: candles, a price line and a forecast
  function pulse(c) {
    const group = new THREE.Group(), N = 34, m4 = new THREE.Matrix4(), cc = new THREE.Color();
    const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1, 0.06), new THREE.MeshLambertMaterial({ fog: true }), N);
    let v = 0, close = [];
    for (let i = 0; i < N; i++) { const d = (rnd() - 0.45) * 0.16; const o = v; v += d; close.push(v); const h = Math.max(0.04, Math.abs(d) * 1.6); m4.makeScale(1, h, 1).setPosition(-1.35 + i * 0.075, (o + v) / 2 * 1.6 - 0.25, 0); bars.setMatrixAt(i, m4); bars.setColorAt(i, cc.set(d >= 0 ? '#3ddc97' : '#ef5b43')); }
    group.add(bars);
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(close.map((y, i) => new THREE.Vector3(-1.35 + i * 0.075, y * 1.6 - 0.25 + 0.02, 0.05))), new THREE.LineBasicMaterial({ color: col('#f7ecd4'), transparent: true, opacity: 0.8 }));
    group.add(ln);
    const fpts = []; let fv = close[N - 1]; for (let i = 0; i <= 12; i++) { fpts.push(new THREE.Vector3(-1.35 + (N - 1 + i) * 0.075, fv * 1.6 - 0.25, 0.05)); fv += 0.035 + Math.sin(i) * 0.02; }
    const fl = new THREE.Line(new THREE.BufferGeometry().setFromPoints(fpts), new THREE.LineDashedMaterial({ color: col(c), dashSize: 0.06, gapSize: 0.04, transparent: true }));
    fl.computeLineDistances(); group.add(fl);
    const tip = halo(c, 0.7, 0.9); tip.position.copy(fpts[12]); group.add(tip);
    const band = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), basic(c, 0.08, true)); band.position.set(fpts[6].x, fpts[6].y, 0); group.add(band);
    group.position.y = 0; group.add(halo(c, 2.6, 0.1));
    return { group, update(t) { const k = (t * 0.25) % 1; fl.geometry.setDrawRange(0, 2 + Math.floor(k * 12)); tip.position.copy(fpts[Math.min(12, 1 + Math.floor(k * 12))]); group.rotation.y = Math.sin(t * 0.3) * 0.3; } };
  }
  // 08 Texture Retrieval: a sphere of tissue tiles; the closest ones light up
  function texture(c) {
    const group = new THREE.Group();
    const ico = new THREE.IcosahedronGeometry(1.0, LOW ? 3 : 4); const pa = ico.attributes.position.array; const seen = new Map(), verts = [];
    for (let i = 0; i < pa.length; i += 3) { const k = pa[i].toFixed(3) + ',' + pa[i + 1].toFixed(3) + ',' + pa[i + 2].toFixed(3); if (!seen.has(k)) { seen.set(k, 1); verts.push(new THREE.Vector3(pa[i], pa[i + 1], pa[i + 2])); } }
    const n = verts.length, im = new THREE.InstancedMesh(new THREE.CircleGeometry(LOW ? 0.085 : 0.06, 6), new THREE.MeshBasicMaterial({ fog: true, side: THREE.DoubleSide, transparent: true }), n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1), one = new THREE.Vector3(1, 1, 1), cc = new THREE.Color();
    const base = [], pal = ['#e58fc0', '#b65fa8', '#6b3fa0', '#f3d6e6', '#d470a6'];
    verts.forEach((v, i) => { q.setFromUnitVectors(z, v.clone().normalize()); m4.compose(v, q, one); im.setMatrixAt(i, m4); const nz = Math.sin(v.x * 5) + Math.sin(v.y * 6 + 1) + Math.sin(v.z * 4 + 2); const b = cc.set(pal[((nz + 3) * 0.8 | 0) % 5]).clone(); base.push(b); im.setColorAt(i, b); });
    group.add(im);
    const target = new THREE.Vector3(0.2, 0.3, 0.93).normalize();
    const order = verts.map((v, i) => [v.distanceTo(target), i]).sort((a, b) => a[0] - b[0]).slice(1, 9).map((x) => x[1]);
    const qi = verts.map((v, i) => [v.distanceTo(target), i]).sort((a, b) => a[0] - b[0])[0][1];
    group.add(halo(c, 2.8, 0.14));
    const hot = new THREE.Color('#ffffff');
    return { group, update(t) { im.rotation.y = Math.sin(t * 0.2) * 0.5; const lit = Math.floor((t * 3) % 12); order.forEach((i, k) => { im.setColorAt(i, cc.copy(base[i]).lerp(hot, k <= lit ? 0.75 : 0)); }); im.setColorAt(qi, cc.set('#ffffff')); im.instanceColor.needsUpdate = true; } };
  }
  // 09 Smart Traffic Signal (coming soon): a signal still on its scaffold
  function traffic(c) {
    const group = new THREE.Group();
    const dashed = (geo) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineDashedMaterial({ color: col(c), dashSize: 0.05, gapSize: 0.04, transparent: true, opacity: 0.85 })); l.computeLineDistances(); return l; };
    const head = dashed(new THREE.BoxGeometry(0.42, 1.15, 0.3)); head.position.y = 0.25; group.add(head);
    const pole = dashed(new THREE.BoxGeometry(0.08, 1.4, 0.08)); pole.position.y = -0.95; group.add(pole);
    const lamps = ['#ef4444', '#f2b33d', '#3ddc97'].map((h, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.12, 32), basic(h, 0.25, true)); m.position.set(0, 0.6 - i * 0.35, 0.16); group.add(m); const hl = halo(h, 0.9, 0); hl.position.copy(m.position); group.add(hl); return [m, hl]; });
    const cars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.07, 0.2), new THREE.MeshLambertMaterial({ fog: true, color: col('#8b93a6') }), 12);
    group.add(cars); const m4 = new THREE.Matrix4();
    const tag = label('COMING SOON', '600 40px Mono', c, 420, 80); tag.scale.multiplyScalar(0.26); tag.position.set(0, -1.85, 0.2); group.add(tag);
    return { group, update(t) { const ph = Math.floor(t / 2.2) % 3; lamps.forEach(([m, hl], i) => { const on = i === ph; m.material.opacity = on ? 1 : 0.18; hl.material.opacity = on ? 0.6 : 0; }); for (let i = 0; i < 12; i++) { const lane = i % 3, k = (i / 3) | 0; const go = ph === 2 ? (t * 0.6 + k * 0.3) % 1.2 : 0; m4.makeTranslation(-0.55 + lane * 0.55, -1.62, 1.2 - k * 0.28 - go); cars.setMatrixAt(i, m4); } cars.instanceMatrix.needsUpdate = true; } };
  }

  // ---------- poses and the scroll timeline ----------
  let K = [], wide = true, ready = false;
  const poses = {};
  function stationPose(i) {
    const s = S0 + i * GAP, f = frame(s), c = f.p.clone().addScaledVector(Y, 1.1);
    if (wide) return { on: true, sc: s - 6.4, up: 1.25, side: -0.25, tgt: c.clone().addScaledVector(f.side, -1.45).addScaledVector(Y, -0.1) };
    return { on: true, sc: s - 9.6, up: 1.0, side: 0, tgt: c.clone().addScaledVector(Y, -2.15) };
  }
  function buildPoses() {
    wide = innerWidth / innerHeight > 1.05;
    poses.hero = wide ? { on: true, sc: 0.5, up: 2.6, side: -3.2, tgt: trackPos(30, 0.2, 5.5) } : { on: true, sc: 0.2, up: 3.4, side: -0.8, tgt: trackPos(26, -5.5, 0.6) };
    poses.about = { on: true, sc: 7, up: 3.2, side: -2.6, tgt: trackPos(26, 1.2, wide ? 1.4 : 0.3) };
    for (let i = 0; i < 9; i++) poses['s' + (i + 1)] = stationPose(i);
    const mid = trackPos(L * 0.52, 0, 0);
    const mt = wide ? mid.clone().add(new THREE.Vector3(-26, 0, 8)) : mid;
    poses.map = { on: false, tgt: mt, pos: mt.clone().add(wide ? new THREE.Vector3(34, 64, 70) : new THREE.Vector3(4, 105, 46)) };
  }
  function layout() {
    buildPoses(); K = [];
    const vh = innerHeight;
    D.querySelectorAll('[data-pose]').forEach((el, j) => { const top = el.getBoundingClientRect().top + scrollY, h = el.offsetHeight; const a = j === 0 ? 0 : top; const b = Math.max(a, top + h - vh); K.push({ y: a, pose: el.dataset.pose, j }, { y: b, pose: el.dataset.pose, j }); });
  }
  const ease = (p) => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  function poseAt(y) {
    if (!K.length) return { pos: trackPos(0.6, 0.6, 0), tgt: trackPos(30, 1.9, 0), sc: 0, glide: 0 };
    let k = 0; while (k < K.length - 2 && y >= K[k + 1].y) k++;
    const A = poses[K[k].pose], B = poses[K[k + 1].pose];
    const span = K[k + 1].y - K[k].y, p = A === B || span <= 0 ? 0 : ease(THREE.MathUtils.clamp((y - K[k].y) / span, 0, 1));
    return blend(A, B, p);
  }
  function poseVec(P) { return P.on ? trackPos(P.sc, P.up, P.side) : P.pos.clone(); }
  function blend(A, B, p) {
    let pos, sc;
    if (A.on && B.on) { sc = A.sc + (B.sc - A.sc) * p; pos = trackPos(sc, A.up + (B.up - A.up) * p, A.side + (B.side - A.side) * p); }
    else { pos = poseVec(A).lerp(poseVec(B), p); sc = A.on ? A.sc : B.on ? B.sc : L / 2; }
    const tgt = A.tgt.clone().lerp(B.tgt, p);
    const g = Math.sin(Math.PI * p);
    if (A.on && B.on && g > 0) tgt.lerp(trackPos(sc + 10, 1.0, 0), g * 0.6);
    return { pos, tgt, sc, glide: g };
  }

  // ---------- input ----------
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  addEventListener('deviceorientation', (e) => { if (e.gamma == null) return; ptr.tx = THREE.MathUtils.clamp(e.gamma / 30, -1, 1); ptr.ty = THREE.MathUtils.clamp((e.beta - 45) / 40, -1, 1); }, { passive: true });
  addEventListener('u9:stop', (e) => { const st = stations[e.detail.index]; if (st) st.flash = 1; });

  let resizeW = 0, resizeH = 0;
  function resize() {
    const w = innerWidth, h = innerHeight;
    if (w === resizeW && Math.abs(h - resizeH) < 140 && resizeW) { layout(); return; }
    resizeW = w; resizeH = h;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 1.05 ? 68 : 52; camera.updateProjectionMatrix();
    G.uPx.value = h * dpr * 0.5;
    layout();
  }
  addEventListener('resize', resize);
  addEventListener('load', () => layout());
  if (window.ResizeObserver) new ResizeObserver(() => layout()).observe(D.body);
  resize();

  // ---------- loop ----------
  let last = performance.now(), smoothY = scrollY, t0 = last, frames = [], tuned = 0, camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), first = true, prevSc = 0, speed = 0;
  const off = new THREE.Vector3();
  function tick(now) {
    requestAnimationFrame(tick);
    if (D.hidden) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000; G.uTime.value = t;
    smoothY += (scrollY - smoothY) * (1 - Math.exp(-dt * 5.5));
    if (Math.abs(scrollY - smoothY) < 0.5) smoothY = scrollY;
    const P = poseAt(smoothY);
    ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 3)); ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 3));
    if (first) { camPos.copy(P.pos); camTgt.copy(P.tgt); first = false; }
    camPos.lerp(P.pos, 1 - Math.exp(-dt * 9)); camTgt.lerp(P.tgt, 1 - Math.exp(-dt * 7));
    const f = frame(P.sc); off.copy(f.side).multiplyScalar(ptr.x * 0.45).addScaledVector(Y, -ptr.y * 0.3);
    camera.position.copy(camPos).add(off);
    camera.lookAt(camTgt);
    { const lift = Math.max(0, camera.position.y - frame(P.sc).p.y - 4); const fd = 0.032 / (1 + lift / 9); G.uFogD.value = fd; scene.fog.density = fd; const mk = Math.min(1, lift / 40); mapTube.visible = mk > 0.01; mapMat.uniforms.uA.value = mk * 0.5; tubeMat.uniforms.uA.value = 1 + mk * 2; for (const st of stations) { st.h.scale.setScalar(7.5 + mk * 26); st.g.scale.setScalar(1 + mk * 1.4); } }
    speed += (Math.min(1, Math.abs(P.sc - prevSc) / Math.max(dt, 0.001) / 40) - speed) * (1 - Math.exp(-dt * 4)); prevSc = P.sc;
    tubeMat.uniforms.uSpeed.value = glowMat.uniforms.uSpeed.value = 1 + speed * 4;
    SOUND.motion(speed);
    updateTrains(t, speed);
    if (ready) for (let i = 0; i < stations.length; i++) {
      const st = stations[i], d = camera.position.distanceTo(st.art.group.position);
      const near = Math.abs(P.sc - st.s) < 40;
      st.art.group.visible = near;
      if (!near) continue;
      st.art.update(t);
      st.art.group.quaternion.slerp(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(camera.position, st.art.group.position, Y)), 1 - Math.exp(-dt * 2));
      const fade = THREE.MathUtils.smoothstep(d, 1.2, 3.6);
      for (const [m, kind, op] of st.fade) { if (kind === 'u') m.uniforms.uFade.value = fade; else if (kind === 'op') { m.opacity = (m.userData.base ?? (m.userData.base = op)) * fade; } }
      st.flash = Math.max(0, st.flash - dt * 0.9);
      const fl = st.flash * st.flash;
      st.ring.scale.setScalar(1 + fl * 0.18); st.h.material.opacity = 0.16 + fl * 0.5;
    }
    renderer.render(scene, camera);
    // quality: watch the first seconds and lower the resolution if frames are slow
    if (tuned < 3 && t > 1.2) { frames.push(dt); if (frames.length >= 60) { frames.sort((a, b) => a - b); const med = frames[30]; frames = []; if (med > 0.024 && dpr > 1) { dpr = Math.max(1, dpr * 0.75); renderer.setPixelRatio(dpr); resizeW = 0; resize(); tuned++; } else tuned = 3; } }
  }
  root.classList.add('gl');
  requestAnimationFrame(tick);
}

// ---------- sound: only after a tap on the sound button ----------
const SOUND = (() => {
  let ctx = null, master, whooshG, on = false;
  const api = { level: 0, motion() {}, toggle };
  const btn = D.getElementById('sound');
  if (btn) btn.addEventListener('click', toggle);
  function start() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 0.7; lp.connect(master);
    [55, 55.35, 82.4].forEach((f, i) => { const o = ctx.createOscillator(); o.type = i === 2 ? 'sine' : 'sawtooth'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = i === 2 ? 0.05 : 0.035; o.connect(g).connect(lp); o.start(); });
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 160; lfo.connect(lg).connect(lp.frequency); lfo.start();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ns = ctx.createBufferSource(); ns.buffer = buf; ns.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6; whooshG = ctx.createGain(); whooshG.gain.value = 0; ns.connect(bp).connect(whooshG).connect(master); ns.start();
    api.motion = (s) => { if (on) whooshG.gain.setTargetAtTime(s * 0.22, ctx.currentTime, 0.15); };
  }
  const NOTES = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
  addEventListener('u9:stop', (e) => { if (!on || !ctx) return; chime(NOTES[e.detail.index] || 523.25); });
  function chime(f) {
    const t = ctx.currentTime;
    [[1, 0.16], [2.01, 0.05], [3.0, 0.025]].forEach(([m, a]) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m; const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4); o.connect(g).connect(master); o.start(t); o.stop(t + 2.5); });
    api.level = 0.6; const dec = () => { api.level *= 0.94; if (api.level > 0.01) requestAnimationFrame(dec); else api.level = 0; }; dec();
  }
  function toggle() {
    if (!ctx) start();
    on = !on; if (ctx.state === 'suspended') ctx.resume();
    master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.4);
    if (btn) { btn.setAttribute('aria-pressed', String(on)); btn.querySelector('span').textContent = on ? 'Sound on' : 'Sound off'; }
    if (on) chime(523.25);
  }
  return api;
})();

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
