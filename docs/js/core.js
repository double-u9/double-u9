// Loading, materials and small drawing helpers shared by every station.
import * as THREE from './three.module.min.js';
export { THREE };
export const V = '?v=2';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const loop = (t, d) => ((t % d) + d) % d;

/* ---- light shared by all live characters; each station recolours it ---- */
export const rim = { value: new THREE.Color('#ffffff') };
export const charMat = () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.rimC = rim;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC;')
      .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        outgoingLight+=rimC*fr*(.35+.65*clamp(normal.y*.5+.6,0.,1.))*(diffuseColor.rgb*.6+.25);
        #include <opaque_fragment>`);
  };
  return m;
};
export const CM = charMat();

/* ---- binary models ---- */
const TYPES = { u16: Uint16Array, u32: Uint32Array };
export async function bin(name) {
  const r = await fetch(`a/${name}.bin${V}`); if (!r.ok) throw new Error(name);
  const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true);
  return { meta: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), b, o: 4 + n };
}
export function image(name) {
  return new Promise((ok, no) => {
    const i = new Image(); i.onload = () => {
      const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.needsUpdate = true; ok(t);
    }; i.onerror = no; i.decoding = 'async'; i.src = `a/${name}.webp${V}`;
  });
}
/* A baked room: one texture, one material, a node per moving part. */
export async function room(name, floorMat) {
  const [f, tex] = await Promise.all([bin(name), image(name)]);
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), g = new THREE.Group(), nodes = {};
  for (const n of f.meta.nodes) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Uint16Array(f.b, f.o + n.pos, n.n * 4), 4, true));
    // uint16 normalised: undo the scale on the mesh
    geo.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(f.b, f.o + n.uv, n.n * 2), 2, true));
    geo.setIndex(new THREE.BufferAttribute(new (n.big ? Uint32Array : Uint16Array)(f.b, f.o + n.idx, n.ni), 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(.5, .5, .5), .9);
    let m = mat;
    if (n.floor != null && floorMat) { geo.addGroup(0, n.floor, 0); geo.addGroup(n.floor, n.ni - n.floor, 1); m = [mat, floorMat(tex)]; }
    const mesh = new THREE.Mesh(geo, m); mesh.position.fromArray(n.lo); mesh.scale.setScalar(n.ext);
    const h = new THREE.Group(); h.position.fromArray(n.pivot); h.add(mesh); h.name = n.name; g.add(h); nodes[n.name] = h;
  }
  return { g, nodes, mat, tex, meta: f.meta };
}
/* Sculpted characters: skinned meshes with a bone table. */
export async function cast(name) {
  const f = await bin(name), out = {};
  for (const c of f.meta.chars) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(f.b, f.o + c.pos, c.n * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(f.b, f.o + c.nor, c.n * 4), 4, true));
    geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(f.b, f.o + c.col, c.n * 4), 4, true));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(f.b, f.o + c.ji, c.n * 4), 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(f.b, f.o + c.jw, c.n * 4), 4, true));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(f.b, f.o + c.idx, c.ni), 1));
    out[c.name] = () => {
      const bones = {}, list = c.bones.map(b => { const o = new THREE.Bone(); o.name = b[0]; o.position.fromArray(b[2]); bones[b[0]] = o; if (b[1] >= 0) bones[c.bones[b[1]][0]].add(o); return o; });
      const m = new THREE.SkinnedMesh(geo, CM); m.add(list[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(list)); m.frustumCulled = false;
      const rest = {}; for (const b of list) rest[b.name] = b.position.clone();
      const g = new THREE.Group(); g.add(m); return { g, m, b: bones, rest };
    };
  }
  return out;
}
/* ---- drawn textures ---- */
/* signs are drawn in metres; browsers round tiny font sizes, so text is set at 200x and scaled down */
function crisp(x) {
  const K = 200, big = f => x.font.replace(/([\d.]+)px/, (_, n) => n * K + 'px'), run = fn => { const f = x.font, b = x.shadowBlur; x.save(); x.font = big(f); x.scale(1 / K, 1 / K); const r = fn(); x.restore(); return r; };
  const ft = x.fillText.bind(x), mt = x.measureText.bind(x); x.fillText = (s, a, b) => run(() => ft(s, a * K, b * K)); x.measureText = s => run(() => ({ width: mt(s).width / K })); return x;
}
export function sign(w, h, px, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
  const x = crisp(c.getContext('2d')), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: !!o.alpha, depthWrite: !o.alpha, side: o.two ? 2 : 0, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.redraw = (...a) => { x.setTransform(px, 0, 0, px, 0, 0); if (o.alpha) x.clearRect(0, 0, w, h); draw(x, w, h, ...a); t.needsUpdate = true; }; m.redraw();
  return m;
}
export const font = (n, s, f = 'Barlow') => `${n} ${s}px ${f}, "Alexandria", system-ui, sans-serif`;
export function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); }
let glowT;
export function glow(col, s = 1, op = .6) {
  if (!glowT) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); glowT = new THREE.CanvasTexture(c); }
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.scale.setScalar(s); return m;
}
/* a cone of light with soft edges */
export function beam(col, r0, r1, h, op = .25) {
  const g = new THREE.CylinderGeometry(r0, r1, h, 32, 1, true); g.translate(0, -h / 2, 0);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col) }, o: { value: op } },
    vertexShader: 'varying vec2 u;varying vec3 n,e;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform vec3 c;uniform float o;varying vec2 u;varying vec3 n,e;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*o*pow(f,2.2)*smoothstep(0.,.9,u.y)*1.2,1.);}' }));
}
/* drifting motes, snow, sparks: one draw call */
export function motes(n, box, col, size, vel = [0, .05, 0], op = .7) {
  const p = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) p[i] = Math.random();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 4));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: new THREE.Vector3(...box[0]) }, b: { value: new THREE.Vector3(...box[1]) }, v: { value: new THREE.Vector3(...vel) }, c: { value: new THREE.Color(col) }, s: { value: size }, o: { value: op } },
    vertexShader: 'attribute vec4 position4;uniform float t,s;uniform vec3 a,b,v;varying float k;void main(){vec3 d=b-a;vec3 q=fract(position.xyz+v*t/d+vec3(sin(t*.3+position.x*40.),0.,cos(t*.23+position.y*40.))*.012);vec4 p=modelViewMatrix*vec4(a+q*d,1.);k=.5+.5*sin(t*1.3+position.x*90.);gl_Position=projectionMatrix*p;gl_PointSize=s*(.5+position.y)*projectionMatrix[1][1]*400./max(.4,-p.z);}'.replace('attribute vec4 position4;', ''),
    fragmentShader: 'uniform vec3 c;uniform float o;varying float k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*o*k*smoothstep(.5,.05,d),1.);}' }));
  m.frustumCulled = false; m.tick = t => { m.material.uniforms.t.value = t; }; return m;
}
export function drop(o) { o.traverse(m => { if (m.geometry) m.geometry.dispose(); for (const k of [].concat(m.material || [])) if (k !== CM) { if (k.map && k.map !== glowT) k.map.dispose(); k.dispose(); } }); }
