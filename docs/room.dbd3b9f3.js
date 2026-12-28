import * as THREE from './js/three.module.min.js';

const root = document.documentElement;
const stage = document.getElementById('stage');
const labelsEl = document.getElementById('labels');
const sheet = document.getElementById('sheet');
const sheetBody = document.getElementById('sheetBody');
const closeBtn = document.getElementById('close');
const dock = document.getElementById('dock');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}
if (webglOK()) start();

async function start() {
  try { await Promise.all([document.fonts.load('italic 120px IS'), document.fonts.load('400 20px Mono')]); } catch (e) {}
  root.classList.add('r3d');
  if (!reduce) root.classList.add('intro');

  const COL = {
    radiohead: '#5ef2d6', vi: '#c6ff5e', checkmate: '#e9edf5', legal: '#f5d27a', nova: '#ff8fd0',
    kino: '#ff9aa8', pulse: '#35e0d0', texture: '#b8a8ff', traffic: '#9ff0a8', skills: '#ffcf9a'
  };
  const NAME = {
    radiohead: 'Radiohead', vi: 'VI', checkmate: 'Checkmate', legal: 'Legal Advisor', nova: 'Nova',
    kino: 'KINO', pulse: 'PULSE', texture: 'Texture', traffic: 'Traffic · soon', skills: 'Skills'
  };

  const phone = () => innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  let PR = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(PR);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  stage.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  /* ---------- helpers ---------- */
  const mats = {};
  const M = (c, r = .8, m = 0, extra = {}) => {
    const k = c + '|' + r + '|' + m + JSON.stringify(extra);
    return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra }));
  };
  function box(w, h, d, mat, x = 0, y = 0, z = 0, parent = scene, cast = true) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o;
  }
  function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, parent = scene, seg = 28) {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    t.userData = { c, g }; return t;
  }
  function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

  const objects = {};   // id -> {group, anchor:Vector3, focus:{d, yaw, pitch}}
  const pickables = [];
  function project(id, group, anchor, focus = {}) {
    group.traverse(o => { if (o.isMesh) { o.userData.pid = id; pickables.push(o); } });
    objects[id] = { group, anchor: new THREE.Vector3(...anchor), focus };
  }

  /* ---------- the room shell ---------- */
  const H = phone() ? 7.4 : 5.0;
  const floorTex = canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(7); const n = 9; const pw = w / n;
    for (let i = 0; i < n; i++) {
      let y = -r() * 400;
      while (y < h) {
        const len = 260 + r() * 380; const t = r();
        g.fillStyle = `hsl(${24 + t * 8},${46 + t * 10}%,${36 + t * 9}%)`;
        g.fillRect(i * pw, y, pw, len);
        g.globalAlpha = .12;
        for (let k = 0; k < 7; k++) { g.fillStyle = r() < .5 ? '#2a1408' : '#f0b27a'; g.fillRect(i * pw + r() * pw, y, 1.4, len); }
        g.globalAlpha = 1; g.fillStyle = 'rgba(40,18,8,.55)'; g.fillRect(i * pw, y, pw, 3);
        y += len;
      }
      g.fillStyle = 'rgba(40,18,8,.5)'; g.fillRect(i * pw, 0, 3, h);
    }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  const floor = box(6.2, .34, 6.2, [M('#5a3524'), M('#5a3524'), new THREE.MeshStandardMaterial({ map: floorTex, roughness: .62 }), M('#3c2218'), M('#4a2c1e'), M('#4a2c1e')], .1, -.17, .1, scene, false);
  floor.receiveShadow = true;
  const plaster = (c1, c2) => canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(3); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${r() * .035})`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
  const wallL = new THREE.MeshStandardMaterial({ map: plaster('#7d5a82', '#8c6585'), roughness: .95 });
  const wallB = new THREE.MeshStandardMaterial({ map: plaster('#8d6377', '#9a6c78'), roughness: .95 });
  const edge = M('#2e2033', .9);
  box(.22, H, 6.42, [edge, wallL, edge, edge, edge, edge], -3.11, H / 2, 0, scene, false).receiveShadow = true;
  // back wall with a window hole: built from 4 pieces
  const wx0 = .95, wx1 = 2.55, wy0 = 1.75, wy1 = 3.45;
  const backMats = [edge, edge, edge, edge, wallB, edge];
  box(wx0 + 3.2, H, .22, backMats, (-3.2 + wx0) / 2, H / 2, -3.11, scene, false);
  box(3.2 - wx1, H, .22, backMats, (wx1 + 3.2) / 2, H / 2, -3.11, scene, false);
  box(wx1 - wx0, wy0, .22, backMats, (wx0 + wx1) / 2, wy0 / 2, -3.11, scene, false);
  box(wx1 - wx0, H - wy1, .22, backMats, (wx0 + wx1) / 2, (wy1 + H) / 2, -3.11, scene, false);
  // skirting
  box(.04, .14, 6.0, M('#3b2832'), -2.98, .07, 0, scene, false);
  box(6.0, .14, .04, M('#4a3138'), 0, .07, -2.98, scene, false);

  // window: dusk sky outside, frame, sill
  const skyTex = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#5a3a7a'); gr.addColorStop(.45, '#e0707a'); gr.addColorStop(.8, '#ffb27a'); gr.addColorStop(1, '#ffd59a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,.9)'; g.beginPath(); g.arc(w * .62, h * .7, 22, 0, 7); g.fill();
    g.fillStyle = '#3a2440';
    const r = rng(11); let x = 0; while (x < w) { const bw = 14 + r() * 26, bh = 20 + r() * 50; g.fillRect(x, h - bh, bw, bh); x += bw; }
    g.fillRect(w * .3, h - 92, 6, 92); g.beginPath(); g.arc(w * .3 + 3, h - 94, 8, Math.PI, 0); g.fill();
  });
  const daySky = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5fa8ee'); gr.addColorStop(.7, '#bfe3ff'); gr.addColorStop(1, '#eef7ff');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.9)';
    for (const [x, y, r] of [[60, 70, 18], [82, 62, 22], [104, 72, 16], [180, 110, 14], [198, 104, 18]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#8a7a8e'; const r = rng(11); let x = 0; while (x < w) { const bw = 14 + r() * 26, bh = 20 + r() * 50; g.fillRect(x, h - bh, bw, bh); x += bw; }
    g.fillRect(w * .3, h - 92, 6, 92); g.beginPath(); g.arc(w * .3 + 3, h - 94, 8, Math.PI, 0); g.fill();
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(wx1 - wx0, wy1 - wy0), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }));
  sky.position.set((wx0 + wx1) / 2, (wy0 + wy1) / 2, -3.2); scene.add(sky);
  const frameM = M('#f1e6da', .6);
  box(wx1 - wx0 + .1, .07, .12, frameM, (wx0 + wx1) / 2, wy1, -3.02);
  box(wx1 - wx0 + .1, .07, .12, frameM, (wx0 + wx1) / 2, wy0, -3.02);
  box(.07, wy1 - wy0, .12, frameM, wx0, (wy0 + wy1) / 2, -3.02);
  box(.07, wy1 - wy0, .12, frameM, wx1, (wy0 + wy1) / 2, -3.02);
  box(.05, wy1 - wy0, .08, frameM, (wx0 + wx1) / 2, (wy0 + wy1) / 2, -3.02);
  box(wx1 - wx0 + .3, .06, .3, frameM, (wx0 + wx1) / 2, wy0 - .04, -2.9);
  // curtain
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(.5, 1.95, 8, 1), M('#e9b98a', .95, 0, { side: THREE.DoubleSide }));
  const cp = curtain.geometry.attributes.position; for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 22) * .04);
  curtain.geometry.computeVertexNormals(); curtain.position.set(wx1 + .27, 2.55, -2.9); curtain.castShadow = true; scene.add(curtain);
  box(2.2, .035, .035, M('#3a2a2a', .4, .6), (wx0 + wx1) / 2 + .15, 3.58, -2.88);
  // small cactus on the sill
  const pot = M('#c8693e', .8);
  cyl(.07, .055, .11, pot, wx0 + .25, wy0 + .07, -2.86);
  cyl(.04, .045, .2, M('#4f8a4a', .7), wx0 + .25, wy0 + .22, -2.86);

  /* ---------- lights ---------- */
  const hemi = new THREE.HemisphereLight(0xffd8c4, 0x2a1a2a, .75); scene.add(hemi);
  let fairMat = null;
  const sun = new THREE.DirectionalLight(0xffa877, 1.6);
  sun.position.set(3.5, 5.5, -9); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
  const lamp = new THREE.SpotLight(0xffc98a, 55, 0, .95, .75, 1.6);
  lamp.position.set(.2, 3.95, .45); lamp.target.position.set(0, 0, .45);
  lamp.castShadow = true; lamp.shadow.mapSize.set(phone() ? 1024 : 2048, phone() ? 1024 : 2048);
  lamp.shadow.bias = -.0004; lamp.shadow.radius = 5; lamp.shadow.camera.near = .5; lamp.shadow.camera.far = 8;
  scene.add(lamp, lamp.target);
  const fill = new THREE.PointLight(0xffb98a, 6, 9, 1.4); fill.position.set(2.2, 2.6, 2.6); scene.add(fill);
  const fillL = new THREE.PointLight(0xffc9a0, 9, 7, 1.3); fillL.position.set(-1.2, 2.4, 2.9); scene.add(fillL);
  const ttLight = new THREE.PointLight(0xffe0c0, 3.5, 2.6, 1.6); ttLight.position.set(-1.9, 1.9, 1.6); scene.add(ttLight);

  // pendant lamp
  box(.012, 1.1, .012, M('#1d1418'), .2, H - .1 - .55 + .45, .45, scene, false);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(.28, .26, 32, 1, true), M('#ffcf8a', .5, 0, { side: THREE.DoubleSide, emissive: '#ff9a40', emissiveIntensity: .25 }));
  shade.position.set(.2, 4.03, .45); scene.add(shade); shade.userData.pid = 'lamp';
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff1d0', toneMapped: false }));
  bulb.position.set(.2, 3.93, .45); scene.add(bulb); bulb.userData.pid = 'lamp';
  {
    const n = 46, geo = new THREE.SphereGeometry(.035, 8, 6), cols = ['#ffd28a', '#ff9ad6', '#9ff3ff', '#ffe9b8'];
    fairMat = new THREE.MeshBasicMaterial({ toneMapped: false }); const fair = new THREE.InstancedMesh(geo, fairMat, n); const mtx = new THREE.Matrix4(); const col = new THREE.Color();
    const y0 = H - .35;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1); let x, z;
      if (u < .5) { const t = u * 2; x = -2.93; z = 2.9 - t * 5.83; } else { const t = (u - .5) * 2; x = -2.93 + t * 5.83; z = -2.93; }
      const sag = Math.abs(Math.sin(u * Math.PI * 6)) * .22;
      mtx.makeTranslation(x, y0 - sag, z); fair.setMatrixAt(i, mtx); fair.setColorAt(i, col.set(cols[i % 4]));
    }
    scene.add(fair);
    const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 120 }, (_, i) => { const u = i / 119; let x, z; if (u < .5) { x = -2.93; z = 2.9 - u * 2 * 5.83; } else { x = -2.93 + (u - .5) * 2 * 5.83; z = -2.93; } return new THREE.Vector3(x, y0 - Math.abs(Math.sin(u * Math.PI * 6)) * .22 + .03, z); })), new THREE.LineBasicMaterial({ color: '#2a1c22' }));
    scene.add(wire);
    // wall clock above the window
    const ck = new THREE.Group(); ck.position.set(1.75, Math.min(H - 1.1, wy1 + .75), -2.97); scene.add(ck);
    const face = canvasTex(256, 256, (c, w) => { c.fillStyle = '#f6efe4'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 4, 0, 7); c.fill(); c.fillStyle = '#2a1c22'; for (let i = 0; i < 12; i++) { c.save(); c.translate(w / 2, w / 2); c.rotate(i / 12 * 6.283); c.fillRect(-3, -w / 2 + 16, 6, i % 3 ? 14 : 26); c.restore(); } });
    const fm = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .06, 40), [M('#2a1c22', .4), new THREE.MeshStandardMaterial({ map: face, roughness: .5 }), M('#2a1c22')]);
    fm.rotation.x = Math.PI / 2; fm.castShadow = true; ck.add(fm);
    const hh = box(.025, .17, .01, M('#2a1c22'), 0, .07, .04, ck, false), mh = box(.018, .25, .01, M('#e5383b'), 0, .11, .045, ck, false);
    hh.geometry.translate(0, .07, 0); mh.geometry.translate(0, .1, 0); hh.position.y = 0; mh.position.y = 0;
    const now = new Date(); hh.rotation.z = -((now.getHours() % 12) + now.getMinutes() / 60) / 12 * 6.283; mh.rotation.z = -now.getMinutes() / 60 * 6.283;
  }

  /* ---------- neon name on the left wall ---------- */
  const neonTex = canvasTex(1024, 512, (g, w, h) => {
    g.font = 'italic 158px IS, serif'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    const draw = (txt, x, y, col) => {
      for (const [b, a] of [[40, .55], [18, .8], [6, 1]]) { g.shadowColor = col; g.shadowBlur = b; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = 6; g.strokeText(txt, x, y); }
      g.shadowBlur = 0; g.globalAlpha = 1; g.strokeStyle = '#ffffff'; g.lineWidth = 2.4; g.strokeText(txt, x, y);
    };
    draw('Mohammed', 70, 210, '#ff7ad9'); draw('Firas', 300, 410, '#7ff4ff');
  });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(phone() ? 5.0 : 4.6, phone() ? 2.5 : 2.3), new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  neon.rotation.y = Math.PI / 2; neon.position.set(-2.97, H - (phone() ? 2.05 : 1.2), phone() ? -.45 : .05); scene.add(neon);
  const neonPink = new THREE.PointLight(0xff6ad0, 5, 4.5, 1.6); neonPink.position.set(-2.3, neon.position.y + .5, -.5); scene.add(neonPink);
  const neonCyan = new THREE.PointLight(0x6ff0ff, 3.5, 4, 1.6); neonCyan.position.set(-2.3, neon.position.y - .5, .9); scene.add(neonCyan);

  /* ---------- rug ---------- */
  const rugTex = canvasTex(512, 384, (g, w, h) => {
    g.fillStyle = '#2f5f61'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e9c98f'; g.lineWidth = 8; g.strokeRect(22, 22, w - 44, h - 44);
    g.lineWidth = 3; g.strokeRect(42, 42, w - 84, h - 84);
    g.fillStyle = '#c4564a';
    for (let i = 0; i < 6; i++) { const x = 80 + i * 70; g.beginPath(); g.moveTo(x, h / 2 - 34); g.lineTo(x + 26, h / 2); g.lineTo(x, h / 2 + 34); g.lineTo(x - 26, h / 2); g.fill(); }
    g.fillStyle = '#e9c98f'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(80 + i * 70, h / 2, 6, 0, 7); g.fill(); }
    const r = rng(5); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${r() * .08})`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.4, .025, 2.5), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }));
  rug.position.set(.15, .012, .55); rug.receiveShadow = true; scene.add(rug);

  /* ---------- Checkmate: low table with a real board ---------- */
  {
    const g = new THREE.Group(); g.position.set(.2, 0, .45); scene.add(g);
    const wood = M('#6b4429', .55);
    box(1.25, .07, 1.25, wood, 0, .46, 0, g);
    for (const [x, z] of [[-.52, -.52], [.52, -.52], [-.52, .52], [.52, .52]]) box(.08, .44, .08, M('#4e2f1c', .6), x, .22, z, g);
    const boardTex = canvasTex(512, 512, (c, w) => {
      c.fillStyle = '#3a2418'; c.fillRect(0, 0, w, w);
      const s = (w - 40) / 8;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#7a4f33' : '#f1e2c6'; c.fillRect(20 + i * s, 20 + j * s, s, s); }
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.02, .05, 1.02), [wood, wood, new THREE.MeshStandardMaterial({ map: boardTex, roughness: .4 }), wood, wood, wood]);
    board.position.y = .52; board.castShadow = board.receiveShadow = true; g.add(board);
    const sq = .98 / 8 * (472 / 492);
    const at = (f, r) => new THREE.Vector3((f - 3.5) * sq, .545, (r - 3.5) * sq);
    const white = M('#f6efe4', .35), black = M('#231a20', .3, .1);
    const piece = (type, f, r, mat) => {
      const p = new THREE.Group(); const s = type === 'p' ? .75 : 1;
      cyl(.036 * s, .042 * s, .02, mat, 0, .01, 0, p, 18);
      cyl(.018 * s, .03 * s, .07 * s, mat, 0, .05 * s, 0, p, 18);
      if (type === 'k') { cyl(.026, .02, .03, mat, 0, .1, 0, p, 18); box(.012, .045, .012, mat, 0, .135, 0, p); box(.035, .012, .012, mat, 0, .135, 0, p); }
      else if (type === 'q') { cyl(.03, .02, .03, mat, 0, .1, 0, p, 18); const b = new THREE.Mesh(new THREE.SphereGeometry(.014, 10, 8), mat); b.position.y = .125; p.add(b); }
      else if (type === 'n') { const h = box(.028, .05, .05, mat, 0, .11, .008, p); h.rotation.x = -.4; }
      else if (type === 'r') { cyl(.03, .028, .035, mat, 0, .1, 0, p, 6); }
      else if (type === 'b') { const b = new THREE.Mesh(new THREE.SphereGeometry(.02, 12, 10), mat); b.scale.y = 1.5; b.position.y = .105; b.castShadow = true; p.add(b); }
      else { const b = new THREE.Mesh(new THREE.SphereGeometry(.02, 12, 10), mat); b.position.y = .075; b.castShadow = true; p.add(b); }
      p.position.copy(at(f, r)); g.add(p); return p;
    };
    // a mid-game position, kept simple
    const W = [['k', 6, 0], ['r', 5, 0], ['q', 3, 1], ['b', 2, 2], ['p', 0, 1], ['p', 1, 2], ['p', 5, 1], ['p', 6, 1], ['p', 7, 2], ['p', 4, 3]];
    const B = [['k', 6, 7], ['r', 3, 7], ['n', 5, 5], ['b', 1, 6], ['p', 0, 6], ['p', 2, 5], ['p', 5, 6], ['p', 6, 6], ['p', 7, 5], ['q', 4, 5]];
    W.forEach(([t, f, r]) => piece(t, f, r, white));
    B.forEach(([t, f, r]) => { const p = piece(t, f, r, black); p.rotation.y = Math.PI; });
    const knight = piece('n', 2, 0, white);
    g.userData.knight = { p: knight, a: at(2, 0), b: at(3, 2) };
    // taken pieces beside the board
    const cap = piece('p', 0, 0, black); cap.position.set(.56, .5, -.3);
    const cap2 = piece('b', 0, 0, black); cap2.position.set(.56, .5, -.18); cap2.rotation.z = Math.PI / 2; cap2.position.y = .515;
    project('checkmate', g, [.2, .82, .45], { d: 4.3 });
    objects.checkmate.anim = g;
  }

  /* ---------- cushions (signs of life) ---------- */
  const cushion = (x, z, c, ry) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.34, .36, .14, 28), M(c, .95)); m.scale.z = .85; m.position.set(x, .08, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); };
  cushion(-.95, 1.35, '#d9805a', .3); cushion(1.35, -.35, '#8c6ab0', .1);

  /* ---------- Radiohead: cabinet and turntable on the left ---------- */
  {
    const g = new THREE.Group(); g.position.set(-2.45, 0, 1.75); scene.add(g);
    const wood = M('#3e2a22', .55);
    box(.85, .58, 1.5, wood, 0, .31, 0, g);
    for (const z of [-.37, .37]) { box(.02, .48, .7, M('#4c3429', .5), .43, .31, z, g); box(.02, .02, .14, M('#d9b27a', .3, .7), .445, .31, z * .3, g); }
    for (const [x, z] of [[-.35, -.65], [.35, -.65], [-.35, .65], [.35, .65]]) cyl(.025, .02, .04, M('#1a1214', .5), x, .01, z, g, 8);
    const tt = new THREE.Group(); tt.position.set(0, .62, -.08); g.add(tt);
    box(.66, .09, .8, M('#1f1a1d', .35, .2), 0, .045, 0, tt);
    box(.66, .006, .8, M('#2b2428', .3, .3), 0, .092, 0, tt, false);
    cyl(.27, .27, .03, M('#b9b9c2', .25, .85), .02, .11, .02, tt, 48);
    const recTex = canvasTex(512, 512, (c, w) => {
      c.fillStyle = '#121014'; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fill();
      for (let r = 80; r < 252; r += 2.5) { c.strokeStyle = `rgba(255,255,255,${(Math.floor(r) % 5 === 0) ? .16 : .07})`; c.lineWidth = 1; c.beginPath(); c.arc(w / 2, w / 2, r, 0, 7); c.stroke(); }
      for (const r of [130, 175, 215]) { c.strokeStyle = 'rgba(0,0,0,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(w / 2, w / 2, r, 0, 7); c.stroke(); }
      const gr = c.createConicGradient(0, w / 2, w / 2); ['#5ef2d6', '#9b7bff', '#ff8fd0', '#ffcf6a', '#5ef2d6'].forEach((col, i) => gr.addColorStop(i / 4, col));
      c.fillStyle = gr; c.beginPath(); c.arc(w / 2, w / 2, 72, 0, 7); c.fill();
      c.fillStyle = 'rgba(20,12,24,.85)'; c.font = '700 15px Mono, monospace'; c.textAlign = 'center'; c.fillText('SIDE A', w / 2, w / 2 - 28); c.fillText('33', w / 2, w / 2 + 40);
      c.fillStyle = '#0c0a0d'; c.beginPath(); c.arc(w / 2, w / 2, 6, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(w / 2, w / 2); c.arc(w / 2, w / 2, 250, -.9, -.45); c.fill();
    });
    const record = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .008, 64), [M('#0c0a0d', .3), new THREE.MeshStandardMaterial({ map: recTex, roughness: .3, metalness: .1 }), M('#0c0a0d', .3)]);
    record.position.set(.02, .13, .02); record.castShadow = true; tt.add(record);
    const arm = new THREE.Group(); arm.position.set(.25, .12, .3); tt.add(arm);
    cyl(.035, .04, .06, M('#c9c9d2', .3, .8), 0, 0, 0, arm, 18);
    const rod = cyl(.008, .008, .4, M('#d9d9e2', .25, .9), 0, .04, -.2, arm, 8); rod.rotation.x = Math.PI / 2;
    box(.03, .02, .05, M('#2a2a2e', .4), 0, .03, -.42, arm);
    arm.rotation.y = .25;
    box(.06, .02, .06, M('#5ef2d6', .4, 0, { emissive: '#5ef2d6', emissiveIntensity: 1.5 }), -.26, .1, .33, tt, false);
    // two speakers
    for (const z of [-.66, .58]) {
      box(.3, .44, .26, M('#3a2a30', .6), .05, .8, z, g);
      for (const [y, r] of [[.72, .085], [.92, .045]]) {
        cyl(r + .015, r + .015, .012, M('#b9a48e', .4, .6), .205, y, z, g, 28).rotation.z = Math.PI / 2;
        cyl(r, r * .6, .03, M('#1a1418', .8), .21, y, z, g, 28).rotation.z = Math.PI / 2;
        cyl(r * .3, r * .3, .02, M('#5c5560', .3, .5), .225, y, z, g, 16).rotation.z = Math.PI / 2;
      }
    }
    // sleeves leaning against the cabinet (invented art)
    const sleeve = (hue, z, rz) => {
      const t = canvasTex(128, 128, (c, w) => { const gr = c.createLinearGradient(0, 0, w, w); gr.addColorStop(0, `hsl(${hue},70%,62%)`); gr.addColorStop(1, `hsl(${hue + 60},60%,30%)`); c.fillStyle = gr; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3; c.beginPath(); c.arc(w * .5, w * .55, w * .25, 0, 7); c.stroke(); });
      const m = new THREE.Mesh(new THREE.BoxGeometry(.012, .42, .42), [new THREE.MeshStandardMaterial({ map: t }), M('#222'), M('#222'), M('#222'), M('#222'), M('#222')]);
      m.position.set(.47, .21, z); m.rotation.z = rz; m.castShadow = true; g.add(m);
    };
    sleeve(170, .25, -.12); sleeve(280, .32, -.18);
    project('radiohead', g, [-2.4, 1.18, 1.7], { d: 4.4 });
    objects.radiohead.record = record; objects.radiohead.arm = arm;
  }

  /* ---------- Nova: small shop shelf on the left wall ---------- */
  {
    const g = new THREE.Group(); g.position.set(-2.82, 1.92, 1.6); scene.add(g);
    box(.38, .045, 1.3, M('#e7d6c2', .6), 0, 0, 0, g);
    for (const z of [-.6, .6]) box(.04, .14, .04, M('#b9a48e', .5), -.12, -.08, z, g);
    const items = [];
    const it = (mesh, z) => { mesh.position.z = z; g.add(mesh); mesh.castShadow = true; items.push(mesh); return mesh; };
    let m = new THREE.Mesh(new THREE.BoxGeometry(.16, .2, .14), M('#e5383b', .6)); m.position.set(.02, .122, 0); it(m, -.45);
    m = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .26, 20), M('#4c7bea', .3, .1)); m.position.set(.02, .152, 0); it(m, -.2);
    const shoe = new THREE.Group(); box(.2, .05, .09, M('#f4f1ea', .7), 0, .03, 0, shoe); box(.1, .06, .09, M('#ff8fd0', .7), -.04, .08, 0, shoe); shoe.position.set(.03, .02, 0); it(shoe, .08);
    m = new THREE.Mesh(new THREE.SphereGeometry(.08, 20, 14), M('#f2c94c', .5)); m.position.set(.02, .1, 0); it(m, .32);
    m = new THREE.Mesh(new THREE.TorusGeometry(.06, .02, 10, 24), M('#8fb4ff', .3, .3)); m.position.set(.02, .1, 0); m.rotation.y = Math.PI / 2; it(m, .5);
    // a little price tag strip
    box(.005, .04, 1.2, M('#8fb4ff', .5, 0, { emissive: '#8fb4ff', emissiveIntensity: .6 }), .195, -.005, 0, g, false);
    project('nova', g, [-2.75, 2.28, 1.6], { d: 4.0 });
    objects.nova.items = items;
  }

  /* ---------- Legal Advisor: bookcase in the back left corner ---------- */
  {
    const g = new THREE.Group(); g.position.set(-2.7, 0, -1.75); scene.add(g);
    const wood = M('#4a2e22', .6);
    box(.56, 2.3, .06, wood, 0, 1.15, -.84, g); box(.56, 2.3, .06, wood, 0, 1.15, .84, g);
    box(.04, 2.3, 1.74, M('#3a241a', .7), -.27, 1.15, 0, g);
    box(.56, .06, 1.74, wood, 0, 2.3, 0, g);
    const shelvesY = [.08, .62, 1.16, 1.7];
    shelvesY.forEach(y => box(.54, .045, 1.68, wood, 0, y, 0, g));
    const r = rng(21); const cols = ['#3b5b8c', '#8c3b4a', '#c8a24a', '#2f6b55', '#6b4a8c', '#a5573a', '#283a5e', '#7a2d34', '#d9c08a'];
    const books = [];
    shelvesY.forEach((y, si) => {
      let z = -.78;
      while (z < .76) {
        const w = .05 + r() * .06; const h = .3 + r() * .16; const c = cols[Math.floor(r() * cols.length)];
        if (si === 3 && z > .2) break;
        const lean = (r() < .08) ? .2 : 0;
        const b = box(.34 + r() * .08, h, w, M(c, .75), .02, y + .025 + h / 2, z + w / 2, g);
        b.rotation.x = lean;
        box(.005, .02, w * .9, M('#e8c77a', .3, .7), .22, y + .025 + h * .78, z + w / 2, g, false);
        books.push(b); z += w + .004 + (lean ? .05 : 0);
      }
    });
    // a scale of justice and a plant on top
    const brass = M('#d9b062', .3, .85);
    cyl(.06, .08, .03, brass, 0, 2.35, .45, g, 18); cyl(.008, .008, .3, brass, 0, 2.5, .45, g, 8);
    const beam = box(.01, .01, .3, brass, 0, 2.64, .45, g);
    for (const z of [.31, .59]) { cyl(.05, .03, .02, brass, 0, 2.53, z, g, 16); }
    cyl(.09, .07, .16, M('#c8693e', .8), 0, 2.41, -.45, g, 18);
    const leafM = M('#3f7d4a', .7);
    for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), leafM); l.scale.set(.5, 1.4, .5); const a = i / 9 * 6.28; l.position.set(Math.cos(a) * .07, 2.6 + (i % 3) * .05, -.45 + Math.sin(a) * .07); l.rotation.set(Math.cos(a) * .6, 0, Math.sin(a) * .6); l.castShadow = true; g.add(l); }
    project('legal', g, [-2.65, 2.15, -1.75], { d: 4.6 });
    objects.legal.book = books[Math.floor(books.length * .42)];
  }

  /* ---------- desk on the back wall: PULSE monitor, microscope, mug ---------- */
  const deskM = M('#5a3a2c', .55);
  box(2.5, .07, .82, deskM, 1.7, .78, -2.55);
  box(.06, .76, .74, M('#43291f', .6), .5, .38, -2.55); box(.06, .76, .74, M('#43291f', .6), 2.9, .38, -2.55);
  box(.5, .4, .7, M('#4b3024', .6), 2.6, .55, -2.55);
  box(.02, .04, .2, M('#d9b27a', .3, .7), 2.6, .6, -2.19);
  // papers and mug
  const pap = box(.3, .01, .22, M('#f3efe6', .9), 1.15, .82, -2.3); pap.rotation.y = .2;
  const pap2 = box(.3, .01, .22, M('#e9e2d4', .9), 1.18, .83, -2.32); pap2.rotation.y = -.1;
  cyl(.05, .045, .11, M('#f2e8da', .5), 2.65, .87, -2.25);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.03, .008, 8, 16), M('#f2e8da', .5)); handle.position.set(2.71, .87, -2.25); scene.add(handle);
  // office chair
  {
    const c = new THREE.Group(); c.position.set(1.9, 0, -1.55); c.rotation.y = .5; scene.add(c);
    const cm = M('#2d2a35', .7);
    box(.5, .08, .48, cm, 0, .48, 0, c); box(.48, .55, .07, cm, 0, .8, .23, c);
    cyl(.03, .03, .4, M('#888', .3, .8), 0, .26, 0, c, 10);
    for (let i = 0; i < 5; i++) { const l = box(.28, .03, .04, M('#222', .4, .5), 0, .05, 0, c); l.rotation.y = i / 5 * 6.28; l.translateX(.14); }
  }
  {
    // PULSE monitor
    const g = new THREE.Group(); g.position.set(1.95, .815, -2.72); scene.add(g);
    box(.32, .02, .2, M('#2a2d36', .4, .5), 0, .01, 0, g);
    box(.05, .34, .04, M('#2a2d36', .4, .5), 0, .18, -.02, g);
    box(1.06, .64, .05, M('#16181f', .4, .3), 0, .56, .02, g);
    const scr = canvasTex(512, 300, () => {});
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(.98, .56), new THREE.MeshBasicMaterial({ map: scr, toneMapped: false }));
    screen.position.set(0, .56, .047); g.add(screen);
    const glow = new THREE.PointLight(0x35e0d0, 2.2, 2.2, 1.8); glow.position.set(0, .56, .4); g.add(glow);
    // keyboard
    const keyTex = canvasTex(256, 80, (c, w, h) => {
      c.fillStyle = '#c9c5d2'; c.fillRect(0, 0, w, h);
      const rows = [14, 14, 13, 12]; rows.forEach((n, j) => { const kw = (w - 10) / 14.6; for (let i = 0; i < n; i++) { c.fillStyle = '#f4f2f8'; c.fillRect(6 + i * kw + j * kw * .3, 5 + j * 15, kw - 2.4, 12); } });
      c.fillStyle = '#f4f2f8'; c.fillRect(w * .28, 66, w * .42, 11);
    });
    box(.6, .022, .18, [M('#c9c5d2'), M('#c9c5d2'), new THREE.MeshStandardMaterial({ map: keyTex, roughness: .55 }), M('#c9c5d2'), M('#c9c5d2'), M('#c9c5d2')], 0, .011, .42, g);
    const mouse = new THREE.Mesh(new THREE.SphereGeometry(.035, 14, 10), M('#f4f2f8', .4)); mouse.scale.set(1, .5, 1.5); mouse.position.set(.42, .02, .42); mouse.castShadow = true; g.add(mouse);
    project('pulse', g, [1.95, 1.62, -2.72], { d: 3.4 });
    objects.pulse.tex = scr;
  }
  {
    // microscope
    const g = new THREE.Group(); g.position.set(.88, .815, -2.62); g.rotation.y = .5; scene.add(g);
    const wm = M('#eeeaf4', .35, .1), dm = M('#2c2840', .4, .3);
    box(.24, .04, .3, wm, 0, .02, 0, g);
    const armG = box(.06, .4, .06, wm, 0, .22, -.1, g); armG.rotation.x = .15;
    box(.18, .02, .16, dm, 0, .17, .03, g);
    const slide = box(.1, .006, .04, M('#ff8fb8', .2, 0, { emissive: '#ff8fb8', emissiveIntensity: .8 }), 0, .184, .03, g, false);
    const tube = cyl(.035, .035, .26, wm, 0, .38, -.02, g, 18); tube.rotation.x = -.35;
    cyl(.022, .03, .06, dm, 0, .27, .02, g, 18);
    cyl(.028, .028, .07, dm, 0, .52, -.07, g, 18).rotation.x = -.35;
    cyl(.04, .04, .03, dm, .05, .2, -.11, g, 18).rotation.z = Math.PI / 2;
    // a floating view of the slide, shown when opened
    const viewTex = canvasTex(256, 256, (c, w) => {
      const r = rng(31);
      c.fillStyle = '#2a1830'; c.fillRect(0, 0, w, w);
      for (let i = 0; i < 220; i++) { const x = r() * w, y = r() * w, s = 6 + r() * 20; c.fillStyle = `hsla(${320 + r() * 60},70%,${55 + r() * 25}%,.55)`; c.beginPath(); c.ellipse(x, y, s, s * .7, r() * 3, 0, 7); c.fill(); }
      for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(80,40,140,${.4 + r() * .4})`; c.beginPath(); c.arc(r() * w, r() * w, 2 + r() * 4, 0, 7); c.fill(); }
    });
    const view = new THREE.Mesh(new THREE.CircleGeometry(.26, 48), new THREE.MeshBasicMaterial({ map: viewTex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
    view.position.set(0, .95, .05); g.add(view);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.26, .285, 48), new THREE.MeshBasicMaterial({ color: '#ffd1f0', transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
    ring.position.copy(view.position); g.add(ring);
    project('texture', g, [.88, 1.5, -2.62], { d: 3.2, target: new THREE.Vector3(.88, 1.45, -2.6) });
    objects.texture.view = view; objects.texture.ring = ring; objects.texture.slide = slide;
  }

  /* ---------- VI: phone on a stand, on a small round table ---------- */
  {
    const g = new THREE.Group(); g.position.set(-1.35, 0, -.75); scene.add(g);
    const wood = M('#7a5638', .5);
    cyl(.32, .32, .04, wood, 0, .6, 0, g, 40);
    cyl(.03, .03, .58, M('#3a2a22', .5), 0, .3, 0, g, 12);
    cyl(.2, .22, .03, M('#3a2a22', .5), 0, .015, 0, g, 24);
    const stand = new THREE.Group(); stand.position.set(0, .62, 0); stand.rotation.y = .75; g.add(stand);
    box(.16, .02, .12, M('#2b2b30', .4, .5), 0, .01, 0, stand);
    const ph = new THREE.Group(); ph.position.set(0, .2, -.01); ph.rotation.x = -.22; stand.add(ph);
    box(.19, .38, .018, M('#111316', .3, .6), 0, 0, 0, ph);
    const screen = canvasTex(256, 512, () => {});
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(.175, .36), new THREE.MeshBasicMaterial({ map: screen, toneMapped: false }));
    sc.position.z = .0095; ph.add(sc);
    // a small wallet next to it
    const wl = box(.2, .04, .14, M('#6b3f2a', .7), .16, .645, .12, g); wl.rotation.y = .4;
    box(.11, .002, .07, M('#c6ff5e', .5), .14, .667, .12, g, false).rotation.y = .4;
    const pl = new THREE.PointLight(0xc6ff5e, 1.2, 1.4, 2); pl.position.set(.1, .95, .2); g.add(pl);
    project('vi', g, [-1.35, 1.12, -.75], { d: 1.9, target: new THREE.Vector3(-1.35, .82, -.75) });
    objects.vi.tex = screen;
  }

  /* ---------- KINO: projector on a crate, throwing a film on the back wall ---------- */
  {
    const g = new THREE.Group(); g.position.set(1.95, 0, 2.15); scene.add(g);
    // crate
    const cr = M('#9a6a42', .8);
    for (const y of [.08, .22, .36]) { box(.62, .1, .62, cr, 0, y, 0, g); }
    box(.64, .03, .64, M('#7a5232', .8), 0, .44, 0, g);
    const pj = new THREE.Group(); pj.position.set(0, .46, 0); g.add(pj);
    // aim at the screen
    const scrPos = new THREE.Vector3(-1.25, 2.2, -2.97);
    pj.lookAt(scrPos.clone().sub(g.position).setY(.46 + 0)); // keep level
    const body = M('#d9cbb8', .45, .35), dark = M('#2a2226', .5, .3);
    box(.3, .24, .46, body, 0, .12, 0, pj);
    box(.31, .03, .47, dark, 0, .245, 0, pj);
    for (let i = 0; i < 5; i++) box(.005, .12, .02, dark, .152, .12, -.15 + i * .05, pj, false);
    const lens = cyl(.065, .075, .14, dark, 0, .12, .29, pj, 24); lens.rotation.x = Math.PI / 2;
    const ring2 = cyl(.072, .072, .02, M('#d9b062', .3, .8), 0, .12, .35, pj, 24); ring2.rotation.x = Math.PI / 2;
    const glass = new THREE.Mesh(new THREE.CircleGeometry(.055, 24), new THREE.MeshBasicMaterial({ color: '#fff1c4', toneMapped: false }));
    glass.position.set(0, .12, .362); pj.add(glass);
    const reelM = M('#b8b0b8', .35, .75), filmM = M('#1a1418', .5);
    const reels = [];
    for (const [z, r] of [[-.2, .17], [.16, .14]]) {
      const reel = new THREE.Group(); reel.position.set(0, .3 + r, z); pj.add(reel);
      const disc = cyl(r * .78, r * .78, .035, filmM, 0, 0, 0, reel, 32); disc.rotation.z = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r, .012, 10, 40), reelM); rim.rotation.y = Math.PI / 2; rim.castShadow = true; reel.add(rim);
      for (let i = 0; i < 3; i++) { const sp = box(.04, r * 1.9, .018, reelM, 0, 0, 0, reel); sp.rotation.x = i * Math.PI / 3; }
      const hub = cyl(.03, .03, .05, reelM, 0, 0, 0, reel, 16); hub.rotation.z = Math.PI / 2;
      box(.025, r + .02, .025, dark, 0, -(r + .02) / 2 - .01, 0, reel);
      reels.push(reel);
    }
    // film screen on the back wall
    const film = canvasTex(512, 320, () => {});
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.1), new THREE.MeshBasicMaterial({ map: film, toneMapped: false, transparent: true }));
    screen.position.copy(scrPos); scene.add(screen);
    // beam
    const from = new THREE.Vector3(); glass.getWorldPosition(from);
    scene.updateMatrixWorld(true); glass.getWorldPosition(from);
    const hw = 1.75 / 2, hh = 1.1 / 2, lr = .03;
    const P = [from.x - lr, from.y - lr, from.z, from.x + lr, from.y - lr, from.z, from.x + lr, from.y + lr, from.z, from.x - lr, from.y + lr, from.z,
      scrPos.x - hw, scrPos.y - hh, scrPos.z + .01, scrPos.x + hw, scrPos.y - hh, scrPos.z + .01, scrPos.x + hw, scrPos.y + hh, scrPos.z + .01, scrPos.x - hw, scrPos.y + hh, scrPos.z + .01];
    const beamGeo = new THREE.BufferGeometry(); beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    beamGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1], 2));
    beamGeo.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
    const beamTex = canvasTex(4, 64, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#ffffff22'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: '#ffe3b0', alphaMap: beamTex, transparent: true, opacity: .05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    beam.renderOrder = 2; scene.add(beam);
    const spot = new THREE.SpotLight(0xffe3b0, 6, 0, .35, .6, 1.4); spot.position.copy(from); spot.target.position.copy(scrPos); scene.add(spot, spot.target);
    project('kino', g, [1.95, 1.3, 2.15], { d: 6.6, target: new THREE.Vector3(-1.1, 2.05, -2.9), dir: new THREE.Vector3(.32, .3, 1).normalize() });
    objects.kino.tex = film; objects.kino.reels = reels; objects.kino.beam = beam; objects.kino.screen = screen;
  }

  /* ---------- Skills: a pinboard above the film ---------- */
  {
    const g = new THREE.Group(); g.position.set(-1.25, phone() ? 4.05 : 3.72, -2.97); scene.add(g);
    const sk = [['Python', '#f5d27a'], ['TypeScript', '#8fb4ff'], ['JavaScript', '#ffe27a'], ['YOLO', '#c6ff5e'], ['ResNet18', '#e9edf5'], ['CLIP', '#ff8fd0'], ['FAISS', '#b8a8ff'], ['Ollama', '#ffd0a8'],
      ['Qdrant', '#ff9aa8'], ['SQLite', '#9ff0a8'], ['XGBoost', '#5ef2d6'], ['SHAP', '#ffcf6a'], ['React', '#7ff4ff'], ['Express', '#e9edf5'], ['Android', '#c6ff5e']];
    const board = canvasTex(1024, 600, (c, w, h) => {
      c.fillStyle = '#c99a62'; c.fillRect(0, 0, w, h);
      const r = rng(9); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() < .5 ? '90,50,20' : '255,230,190'},${r() * .18})`; c.fillRect(r() * w, r() * h, 3, 3); }
      c.strokeStyle = '#6b4429'; c.lineWidth = 26; c.strokeRect(0, 0, w, h);
      c.fillStyle = '#2a1c22'; c.font = 'italic 64px IS, serif'; c.fillText('What I build with', 52, 92);
      c.font = '600 34px Mono, monospace'; let x = 52, y = 150;
      sk.forEach(([t, col], i) => {
        const tw = c.measureText(t).width + 36; if (x + tw > w - 40) { x = 52; y += 98; }
        c.save(); c.translate(x + tw / 2, y + 34); c.rotate((r() - .5) * .08);
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-tw / 2 + 5, -29, tw, 66);
        c.fillStyle = col; c.fillRect(-tw / 2, -34, tw, 66); c.fillStyle = '#1b1218'; c.fillText(t, -tw / 2 + 18, 12);
        c.fillStyle = '#e5383b'; c.beginPath(); c.arc(0, -30, 7, 0, 7); c.fill(); c.restore();
        x += tw + 20;
      });
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, .04), [M('#6b4429'), M('#6b4429'), M('#6b4429'), M('#6b4429'), new THREE.MeshStandardMaterial({ map: board, roughness: .9 }), M('#6b4429')]);
    m.castShadow = true; g.add(m);
    project('skills', g, [-1.25, g.position.y + .78, -2.95], { d: 6.2, target: new THREE.Vector3(-1.25, g.position.y, -2.9), dir: new THREE.Vector3(.25, .12, 1).normalize() });
  }

  /* ---------- Traffic: a small signal by the plant, coming soon ---------- */
  {
    const g = new THREE.Group(); g.position.set(2.62, 0, .55); scene.add(g);
    cyl(.12, .14, .04, M('#3a3a3e', .5, .4), 0, .02, 0, g, 20);
    cyl(.025, .025, .9, M('#4a4a50', .4, .6), 0, .47, 0, g, 12);
    box(.16, .44, .14, M('#1c1c20', .5, .3), 0, 1.1, 0, g);
    const lamps = ['#ff4a4a', '#ffc94a', '#5dff7a'].map((c, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(.048, 16, 12), new THREE.MeshStandardMaterial({ color: '#222', emissive: c, emissiveIntensity: .05, roughness: .3 }));
      m.position.set(0, 1.24 - i * .13, .07); g.add(m);
      const hood = box(.12, .012, .05, M('#111', .5), 0, 1.24 - i * .13 + .05, .09, g, false); return m;
    });
    const tag = box(.26, .09, .01, M('#e8e86a', .5, 0, { emissive: '#e8e86a', emissiveIntensity: .25 }), 0, .62, .03, g, false);
    tag.rotation.z = -.12;
    project('traffic', g, [2.62, 1.48, .55], { d: 3.6 });
    objects.traffic.lamps = lamps;
  }
  // a floor plant in the corner by the window
  {
    const g = new THREE.Group(); g.position.set(2.6, 0, -1.45); scene.add(g);
    cyl(.2, .15, .36, M('#e9e1d4', .6), 0, .18, 0, g, 24);
    const leafM = M('#2f6e45', .65), leafM2 = M('#4f9a5a', .65);
    const r = rng(41);
    for (let i = 0; i < 11; i++) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), i % 2 ? leafM : leafM2);
      l.scale.set(.32, 1, .1); const a = r() * 6.28, t = .3 + r() * .5;
      l.position.set(Math.cos(a) * .12, .55 + r() * .45, Math.sin(a) * .12); l.rotation.set(Math.sin(a) * t, a, Math.cos(a) * t);
      l.castShadow = true; g.add(l);
    }
  }
  // a guitar-free, person-free sign of life: sneakers by the cushion
  {
    const s = new THREE.Group(); s.position.set(-.6, 0, 2.55); s.rotation.y = -.4; scene.add(s);
    for (const x of [-.07, .07]) { box(.1, .06, .26, M('#f4f1ea', .7), x, .03, 0, s); box(.1, .05, .12, M('#e5383b', .7), x, .08, -.05, s); }
  }

  /* ---------- dynamic textures ---------- */
  function drawPulse(t, live) {
    const { c, g } = objects.pulse.tex.userData; const w = c.width, h = c.height;
    g.fillStyle = '#0d1418'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(53,224,208,.12)'; g.lineWidth = 1;
    for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, h - 20); g.stroke(); }
    for (let y = 40; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = '#7ef0e4'; g.font = '600 20px Mono, monospace'; g.fillText('PULSE · 5 models · 1 forecast', 18, 28);
    const series = [['#35e0d0', 0], ['#6a7cff', 1.7], ['#ffcf6a', 3.1]];
    series.forEach(([col, ph], k) => {
      g.strokeStyle = col; g.lineWidth = k ? 2 : 3.2; g.globalAlpha = k ? .55 : 1; g.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const u = x / w * 9 + t * (live ? .9 : .35) + ph;
        const y = h * .58 - Math.sin(u) * 30 - Math.sin(u * 2.3) * 14 - Math.sin(u * .4) * 22 - x / w * 40;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    });
    g.globalAlpha = 1;
    const bx = w - 8 - ((t * 60) % (w - 16));
    g.fillStyle = 'rgba(53,224,208,.9)'; g.beginPath(); g.arc(w - 26, 24, 7 + Math.sin(t * 4) * 2, 0, 7); g.fill();
    if (live) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(bx, 40, 3, h - 60); }
    objects.pulse.tex.needsUpdate = true;
  }
  function drawPhone(t, live) {
    const { c, g } = objects.vi.tex.userData; const w = c.width, h = c.height;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0e1a14'); gr.addColorStop(1, '#13261c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c6ff5e'; g.font = '700 30px Amiri, serif'; g.textAlign = 'center'; g.fillText('فاي', w / 2, 62);
    g.fillStyle = 'rgba(198,255,94,.12)'; g.beginPath(); g.roundRect(22, 96, w - 44, 130, 18); g.fill();
    g.fillStyle = '#eafff0'; g.font = '700 22px Amiri, serif'; g.fillText('حوّل ٢٥ ألف لعلي', w / 2, 150);
    g.fillStyle = 'rgba(234,255,240,.6)'; g.font = '400 15px Mono, monospace'; g.fillText('25,000 IQD', w / 2, 192);
    const k = live ? (Math.sin(t * 1.6) * .5 + .5) : .1;
    g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.roundRect(22, h - 120, w - 44, 64, 32); g.fill();
    g.fillStyle = '#c6ff5e'; g.beginPath(); g.arc(54 + k * (w - 108 - 32), h - 88, 26, 0, 7); g.fill();
    g.fillStyle = 'rgba(234,255,240,.55)'; g.font = '400 14px Mono, monospace'; g.fillText(k > .9 ? 'sent' : 'slide to confirm', w / 2 + 16, h - 83);
    g.textAlign = 'left';
    objects.vi.tex.needsUpdate = true;
  }
  const filmR = rng(77);
  const stars = Array.from({ length: 40 }, () => [filmR(), filmR(), filmR()]);
  function drawFilm(t, live) {
    const { c, g } = objects.kino.tex.userData; const w = c.width, h = c.height;
    const u = live ? t : 0;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1b1440'); gr.addColorStop(.6, '#c2557a'); gr.addColorStop(1, '#ffb27a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    stars.forEach(([x, y, s]) => { g.fillStyle = `rgba(255,255,255,${.3 + .4 * Math.sin(u * 3 + s * 9) ** 2})`; g.fillRect(x * w, y * h * .5, 2, 2); });
    g.fillStyle = '#ffe9b8'; g.beginPath(); g.arc(w * .7, h * .62 - Math.sin(u * .5) * 10, 26, 0, 7); g.fill();
    g.fillStyle = '#2a1430'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * .78);
    for (let x = 0; x <= w; x += 20) g.lineTo(x, h * .78 - Math.sin(x * .03 + 1) * 14 - Math.sin(x * .011) * 18);
    g.lineTo(w, h); g.fill();
    // a little paper boat drifting across
    const q = w / 320, bx = w * .5 + Math.sin(u * .3) * w * .28, by = h * .9;
    g.fillStyle = '#fff4e6'; g.beginPath(); g.moveTo(bx - 34 * q, by - 10 * q); g.lineTo(bx + 34 * q, by - 10 * q); g.lineTo(bx + 24 * q, by + 4 * q); g.lineTo(bx - 24 * q, by + 4 * q); g.fill();
    g.beginPath(); g.moveTo(bx, by - 12 * q); g.lineTo(bx, by - 52 * q); g.lineTo(bx + 26 * q, by - 12 * q); g.fill();
    g.beginPath(); g.moveTo(bx - 3 * q, by - 14 * q); g.lineTo(bx - 3 * q, by - 42 * q); g.lineTo(bx - 22 * q, by - 14 * q); g.fill();
    const fy = h * .3 + Math.sin(u * 1.3) * 8 * q, fx = (w * .3 + u * 14 * q) % (w + 40 * q), fl = Math.sin(u * 7) * 6 * q;
    g.strokeStyle = '#2a1430'; g.lineWidth = 3.5 * q; g.lineCap = 'round'; g.beginPath(); g.moveTo(fx - 14 * q, fy - fl); g.quadraticCurveTo(fx - 6 * q, fy - 6 * q, fx, fy); g.quadraticCurveTo(fx + 6 * q, fy - 6 * q, fx + 14 * q, fy - fl); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `600 ${20 * w / 512}px Mono, monospace`; g.fillText('KINO', 16, h - 20);
    if (live) { g.fillStyle = `rgba(255,255,255,${filmR() * .05})`; g.fillRect(0, 0, w, h); }
    objects.kino.tex.needsUpdate = true;
  }
  drawPulse(0, false); drawPhone(0, false); drawFilm(0, false);

  /* ---------- labels ---------- */
  const order = ['radiohead', 'vi', 'checkmate', 'legal', 'nova', 'kino', 'pulse', 'texture', 'traffic', 'skills'];
  const tags = {};
  order.forEach(id => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tag' + (id === 'traffic' ? ' soon' : '');
    b.textContent = NAME[id]; b.style.setProperty('--c', COL[id]);
    b.addEventListener('click', e => { e.stopPropagation(); open(id); });
    labelsEl.appendChild(b); tags[id] = b;
  });
  labelsEl.removeAttribute('aria-hidden');

  /* ---------- camera fit, tilt and focus ---------- */
  let DIR = new THREE.Vector3(1, .78, 1).normalize();
  const box3 = new THREE.Box3(new THREE.Vector3(-3.25, -.34, -3.25), new THREE.Vector3(3.25, H, 3.25));
  const corners = []; for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) corners.push(new THREE.Vector3(x ? box3.max.x : box3.min.x, y ? box3.max.y : box3.min.y, z ? box3.max.z : box3.min.z));
  const home = { target: new THREE.Vector3(0, 1.75, 0), d: 20, ox: 0, oy: 0 };
  let W = 1, Hh = 1;
  function fit() {
    const dockH = dock.offsetHeight; root.style.setProperty('--dockH', dockH + 'px');
    DIR = new THREE.Vector3(1, phone() ? 1.32 : .78, 1).normalize();
    W = stage.clientWidth; Hh = stage.clientHeight;
    renderer.setSize(W, Hh, false); camera.aspect = W / Hh; camera.clearViewOffset();
    const topPad = 44 / Hh * 2, botPad = (dockH + 6) / Hh * 2;   // keep the header and the dock clear
    let lo = 4, hi = 60;
    for (let i = 0; i < 30; i++) {
      const d = (lo + hi) / 2; place(home.target, d, 0, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      let mx = 0, my = 0, minY = 1, maxY = -1;
      corners.forEach(c => { const p = c.clone().project(camera); mx = Math.max(mx, Math.abs(p.x)); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); });
      const ok = mx < (phone() ? 1.38 : .9) && (maxY - minY) < (2 - topPad - botPad) * .97;
      if (ok) hi = d; else lo = d;
    }
    home.d = hi * 1.05;
    // centre the box vertically in the space under the header
    place(home.target, home.d, 0, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    let minY = 1, maxY = -1, minX = 1, maxX = -1;
    corners.forEach(c => { const p = c.clone().project(camera); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); });
    const want = ((1 - topPad) + (-1 + botPad)) / 2; // centre of the usable band, in NDC
    home.oy = (want - (minY + maxY) / 2) * Hh / 2;
    home.ox = ((minX + maxX) / 2) * W / 2;
    if (!focusId) { cur.ox = home.ox; cur.oy = home.oy; if (!introRunning) { cur.d = home.d; } }
  }
  function place(target, d, yaw, pitch, base = DIR) {
    const dir = base.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    dir.applyAxisAngle(side, pitch);
    camera.position.copy(target).addScaledVector(dir, d); camera.lookAt(target);
  }

  const cur = { target: home.target.clone(), d: 40, ox: 0, oy: 0, yaw: 0, pitch: 0, dir: null };
  let focusId = null, introRunning = !reduce, introT = 0, introStart = performance.now();
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };

  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    tilt.tx = (e.clientX / innerWidth - .5) * 2; tilt.ty = (e.clientY / innerHeight - .5) * 2;
  });
  let gyroBase = null;
  function onTilt(e) {
    if (e.gamma == null) return;
    if (!gyroBase) gyroBase = { b: e.beta, g: e.gamma };
    tilt.tx = Math.max(-1, Math.min(1, (e.gamma - gyroBase.g) / 22));
    tilt.ty = Math.max(-1, Math.min(1, (e.beta - gyroBase.b) / 22));
  }
  if (!reduce) addEventListener('deviceorientation', onTilt);
  // drag to look around on touch
  let drag = null;
  stage.addEventListener('pointerdown', e => { lastActive = clock ? clock.elapsedTime : 0; drag = { x: e.clientX, y: e.clientY, tx: tilt.tx, ty: tilt.ty, moved: 0 }; if (introRunning) introT = 9; });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) / innerWidth, dy = (e.clientY - drag.y) / innerHeight;
    drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
    if (e.pointerType === 'touch') { tilt.tx = Math.max(-1, Math.min(1, drag.tx - dx * 3)); tilt.ty = Math.max(-1, Math.min(1, drag.ty - dy * 3)); }
  });
  addEventListener('pointerup', e => {
    const d = drag; drag = null;
    if (!d || d.moved > .02) return;
    const r = renderer.domElement.getBoundingClientRect();
    if (e.clientY > r.bottom || e.clientY < r.top) return;
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(pickables.concat([shade, bulb]), false)[0];
    if (hit && hit.object.userData.pid === 'lamp') { day = !day; lastActive = clock.elapsedTime; return; }
    if (hit) open(hit.object.userData.pid); else if (focusId) close();
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && focusId) { close(); return; }
    if (introRunning) introT = 9;
    if (focusId && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const i = order.indexOf(focusId); open(order[(i + (e.key === 'ArrowRight' ? 1 : order.length - 1)) % order.length]);
    }
  });

  const infos = {}; document.querySelectorAll('.list li').forEach(li => { infos[li.dataset.id] = li.querySelector('.info'); });
  let lastFocus = null;
  function open(id) {
    if (!objects[id]) return;
    if (!focusId) { lastFocus = document.activeElement; try { history.pushState({ room: 1 }, ''); } catch (e) {} }
    focusId = id; root.classList.add('focus');
    const info = infos[id].cloneNode(true); info.className = '';
    const sk = info.querySelector('.sk');
    if (sk) { const parts = sk.textContent.split('·').map(s => s.trim()).filter(Boolean); sk.textContent = ''; parts.forEach(p => { const s = document.createElement('span'); s.textContent = p; sk.appendChild(s); }); }
    const h2 = info.querySelector('h2'); if (h2) h2.id = 'sheetTitle';
    sheetBody.replaceChildren(...info.childNodes);
    sheet.style.setProperty('--c', COL[id]);
    sheet.hidden = false;
    if (lastFocus && lastFocus.classList && lastFocus.classList.contains('tag')) closeBtn.focus({ preventScroll: true });
    objects[id].t0 = clock.elapsedTime;
  }
  function close(fromPop) {
    if (!focusId) return;
    if (fromPop !== true && history.state && history.state.room) { history.back(); return; }
    focusId = null; root.classList.remove('focus'); sheet.hidden = true;
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  closeBtn.addEventListener('click', () => close());
  addEventListener('popstate', () => { if (focusId) close(true); });
  window.__room = { day: () => { day = !day; lastActive = clock.elapsedTime; }, open, close };

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  const v = new THREE.Vector3();
  const ease = t => 1 - Math.pow(1 - t, 3);
  let raf, visible = true;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) loop(); });
  addEventListener('resize', () => { fit(); });
  fit();
  if (reduce) { cur.d = home.d; }
  let frame = 0, perf = 0, skip = 0, lastActive = 0, day = false, dayK = 0, enStart = 0;
  function loop() {
    if (!visible) return;
    raf = requestAnimationFrame(loop);
    const still = !focusId && !introRunning && clock.elapsedTime - lastActive > 6 && Math.abs(dayK - (day ? 1 : 0)) < .01;
    if (still && skip++ % 3) return;
    const rdt = Math.min(clock.getDelta(), .25), dt = Math.min(rdt, .05), t = clock.elapsedTime;
    // intro: the camera settles into the room
    if (introRunning) {
      introT = introT >= 9 ? 9 : (performance.now() - introStart) / 1600; const k = ease(Math.min(1, introT));
      cur.d = home.d * (1.55 - .55 * k); cur.yaw = -.5 * (1 - k); cur.pitch = .12 * (1 - k);
      if (introT >= 1) { introRunning = false; root.classList.remove('intro'); }
    }
    if (Math.abs(tilt.tx - tilt.x) > .02 || Math.abs(tilt.ty - tilt.y) > .02) lastActive = t;
    tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 4); tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 4);
    const idle = reduce ? 0 : Math.sin(t * .25) * .03;
    let goal;
    if (focusId) {
      const o = objects[focusId]; const fd = (o.focus.d || 4) * (phone() ? 1.55 : 1);
      const wide = innerWidth >= 900;
      goal = { target: o.focus.target ? o.focus.target.clone() : o.anchor.clone().add(new THREE.Vector3(0, -.25, 0)), d: fd * (wide ? 1.2 : 1), ox: wide ? Math.min(250, W * .17) : 0, oy: wide ? 0 : Hh * .2, dir: o.focus.dir || DIR };
    } else goal = { target: home.target, d: home.d, ox: home.ox, oy: home.oy, dir: DIR };
    const k = reduce ? 1 : 1 - Math.exp(-rdt * 3.2);
    cur.target.lerp(goal.target, k);
    if (!introRunning) cur.d += (goal.d - cur.d) * k;
    cur.ox += (goal.ox - cur.ox) * k; cur.oy += (goal.oy - cur.oy) * k;
    const yaw = (introRunning ? cur.yaw : 0) + tilt.x * .14 + idle, pitch = (introRunning ? cur.pitch : 0) - tilt.y * .06;
    if (!cur.dir) cur.dir = DIR.clone(); cur.dir.lerp(goal.dir, k).normalize();
    place(cur.target, cur.d, yaw, pitch, cur.dir);
    camera.setViewOffset(W, Hh, cur.ox, cur.oy, W, Hh);
    camera.updateProjectionMatrix();

    // life
    const R = objects.radiohead, live = id => focusId === id;
    R.record.rotation.y -= dt * (live('radiohead') ? 3.4 : .55);
    R.arm.rotation.y += ((live('radiohead') ? .55 : .25) - R.arm.rotation.y) * Math.min(1, dt * 3);
    const K = objects.kino; K.reels.forEach((r, i) => r.rotation.x -= dt * (live('kino') ? 3 : .6) * (i ? 1 : -1));
    K.beam.material.opacity += ((live('kino') ? .11 : .045) - K.beam.material.opacity) * Math.min(1, dt * 3);
    if (frame % 2 === 0) { drawPulse(t, live('pulse')); drawFilm(t, live('kino')); }
    if (frame % 3 === 0) drawPhone(t, live('vi'));
    const ch = objects.checkmate.anim.userData.knight;
    if (live('checkmate')) {
      const p = ((t - objects.checkmate.t0) % 3) / 1.1; const q = Math.min(1, Math.max(0, p - .2));
      const e2 = ease(q); ch.p.position.lerpVectors(ch.a, ch.b, e2); ch.p.position.y = ch.a.y + Math.sin(e2 * Math.PI) * .16;
    } else ch.p.position.lerp(ch.a, Math.min(1, dt * 4));
    const T = objects.texture; const tv = live('texture') ? 1 : 0;
    T.view.material.opacity += (tv - T.view.material.opacity) * Math.min(1, dt * 4); T.ring.material.opacity = T.view.material.opacity * .9;
    T.view.lookAt(camera.position); T.ring.lookAt(camera.position); T.view.rotation.z = t * .2;
    T.slide.material.emissiveIntensity = .6 + Math.sin(t * 3) * .3;
    const N = objects.nova; N.items.forEach((m, i) => { const on = live('nova') ? (Math.floor(t * 1.5) % N.items.length === i) : false; m.position.y += ((on ? .06 : 0) + (m.userData.y0 ?? (m.userData.y0 = m.position.y)) - m.position.y) * Math.min(1, dt * 6); });
    const L = objects.legal.book; L.userData.x0 ??= L.position.x; L.position.x += ((live('legal') ? L.userData.x0 + .2 : L.userData.x0) - L.position.x) * Math.min(1, dt * 4);
    const tl = objects.traffic.lamps; const ph = Math.floor(t / (live('traffic') ? 1 : 2.5)) % 3;
    tl.forEach((m, i) => m.material.emissiveIntensity = (i === 2 - ph ? 2.4 : .05));
    if (!enStart) enStart = performance.now();
    // entrance: neon flickers on, then the lamp, then the string lights and window
    const en = (reduce || introT >= 9) ? 1 : Math.min(1, (performance.now() - enStart) / 2100);
    const cl = x => Math.max(0, Math.min(1, x));
    const neonK = en >= .42 ? 1 : ((Math.sin(en * 90) > .2 && en > .08) ? .9 : .06);
    const lampK = cl((en - .42) / .22), restK = cl((en - .58) / .4);
    dayK += ((day ? 1 : 0) - dayK) * (reduce ? 1 : Math.min(1, rdt * 2.5));
    if (sky.material.map !== (dayK > .5 ? daySky : skyTex)) { sky.material.map = dayK > .5 ? daySky : skyTex; sky.material.needsUpdate = true; }
    hemi.intensity = .08 + .75 * restK * (1 + dayK * 1.3);
    sun.intensity = 1.6 * restK * (1 + dayK * 1.4); sun.color.setRGB(1, .66 + dayK * .3, .47 + dayK * .45);
    lamp.intensity = 55 * lampK * (1 - dayK * .8);
    bulb.material.color.setScalar(.15 + .85 * lampK * (1 - dayK * .5)); shade.material.emissiveIntensity = .25 * lampK * (1 - dayK);
    fill.intensity = 6 * restK * (1 + dayK * .6); fillL.intensity = 9 * restK * (1 + dayK * .4); ttLight.intensity = 3.5 * restK;
    neonPink.intensity = 5 * neonK * (1 - dayK * .6); neonCyan.intensity = 3.5 * neonK * (1 - dayK * .6);
    if (fairMat) fairMat.color.setScalar(restK * (1 - dayK * .55));
    sky.material.color.setScalar(.12 + .88 * restK);
    renderer.toneMappingExposure = 1.05 + dayK * .12;
    neon.material.opacity = neonK * (1 - dayK * .4) * (.92 + Math.sin(t * 9) * .02 + (Math.random() < .004 ? -.4 : 0));

    renderer.render(scene, camera);

    // labels follow their objects
    if (!focusId) {
      const P = order.map(id => {
        v.copy(objects[id].anchor).project(camera);
        const el = tags[id]; el._w ??= el.offsetWidth; el._h ??= el.offsetHeight;
        return { id, x: (v.x * .5 + .5) * W, y: (-v.y * .5 + .5) * Hh, w: el._w, h: el._h };
      });
      for (let it = 0; it < 6; it++) for (let i = 0; i < P.length; i++) for (let j = 0; j < P.length; j++) {
        if (i === j) continue; const a = P[i], b = P[j];
        if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 4 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 3 && a.y <= b.y) {
          a.y = b.y - (a.h + b.h) / 2 - 3;
        }
      }
      P.forEach(p => { const x = Math.max(p.w / 2 + 6, Math.min(W - p.w / 2 - 6, p.x)); tags[p.id].style.transform = `translate(${x}px,${p.y}px) translate(-50%,-100%)`; });
    }
    frame++;
    if (frame > 20 && frame <= 110) { perf += rdt; if (frame === 110 && perf / 90 > .034 && PR > 1.25) { PR = 1.25; renderer.setPixelRatio(PR); fit(); } }
  }
  loop();
  window.__roomReady = true;
}
