// Loading, materials and small drawing helpers shared by every station.
import * as THREE from './three.module.min.js';
export { THREE };
export const V = '?v=3';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const loop = (t, d) => ((t % d) + d) % d;

/* ---- light shared by all live characters; each station recolours it ---- */
export const rim = { value: new THREE.Color('#ffffff') };
/* One material for every character. The vertex colour's alpha says what a surface is made of
   (skin, cloth, knit, denim, leather, hair, eye, gloss, fur); weave, grain, strands and irises are drawn here. */
export const charMat = () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.rimC = rim;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB,vNb;varying float vM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;vNb=normal;\n#ifdef USE_COLOR_ALPHA\nvM=color.a*9.107;\n#else\nvM=10.;\n#endif\n');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform vec3 rimC;varying vec3 vB,vNb;varying float vM;int mt;float nearK;
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float bmp(vec3 p){vec3 a=abs(vNb);vec2 q=a.z>a.x?p.xy:p.zy;
 if(mt==1)return ns(p*700.)*.00010+ns(p*150.)*.00022;
 if(mt==2)return (sin(q.x*2600.)*sin(q.y*2600.))*.00010+ns(p*55.)*.0011;
 if(mt==3)return abs(sin(q.x*820.+sin(q.y*820.)*.9))*.0008+ns(p*50.)*.0008;
 if(mt==4)return sin((q.x+q.y)*2400.)*.00012+ns(p*90.)*.0010;
 if(mt==5)return ns(p*420.)*.0006+ns(p*70.)*.0010;
 if(mt==6){float an=atan(p.x,p.z+.03);return ns(vec3(an*58.,p.y*26.,p.z*20.))*.0016+ns(vec3(an*150.,p.y*40.,p.z*30.))*.0009;}
 if(mt==0)return ns(p*vec3(520.,240.,520.))*.0022+ns(p*70.)*.0016;
 return 0.;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 mt=int(vM+.5);nearK=1.-smoothstep(.0009,.0032,length(fwidth(vB)));
 if(mt==7){vec3 n=normalize(vNb);float r=acos(clamp(n.z,-1.,1.)),an=atan(n.y,n.x);vec3 ir=diffuseColor.rgb;float w=fwidth(r)+.012;
  float fib=.72+.5*ns(vec3(an*7.,r*9.,1.))+.25*smoothstep(.30,.42,r);vec3 c=ir*1.5*fib*(1.1-.55*smoothstep(.40,.60,r)+.35*clamp(-n.y*3.,0.,1.));
  c=mix(vec3(.012),c,smoothstep(.235-w,.235+w,r));c=mix(c,ir*.10,smoothstep(.50,.585,r));vec3 sc=vec3(.86,.83,.79)*(1.-.28*smoothstep(.7,1.5,r))*mix(.55,1.,smoothstep(.75,.1,n.y));
  diffuseColor.rgb=mix(c,sc,smoothstep(.60-w,.60+w,r));}
 else if(mt==2||mt==4){float k=ns(vB*38.);diffuseColor.rgb*=.90+.2*k;if(mt==4)diffuseColor.rgb*=.86+.30*ns(vB*vec3(900.,70.,900.));}
 else if(mt==6){float an=atan(vB.x,vB.z+.03);diffuseColor.rgb*=.66+.50*ns(vec3(an*60.,vB.y*18.,vB.z*9.))+.22*ns(vec3(an*160.,vB.y*30.,vB.z*30.));}
 else if(mt==0)diffuseColor.rgb*=.80+.42*ns(vB*vec3(300.,120.,300.));
 else if(mt==1)diffuseColor.rgb*=1.+.05*(ns(vB*230.)-.5);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mt==1?.50:mt==2?.88:mt==3?.95:mt==4?.84:mt==5?.42:mt==6?.46:mt==7?.10:mt==8?.24:mt==0?.95:mt==10?.40:.72;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 if(nearK>.01&&mt!=7&&mt!=8&&mt<9){vec3 px=dFdx(vB),py=dFdy(vB);float h=bmp(vB);vec2 dh=vec2(bmp(vB+px)-h,bmp(vB+py)-h)*nearK;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2));}`)
      .replace('#include <opaque_fragment>', `float nv=clamp(dot(normalize(vViewPosition),normal),0.,1.),fr=pow(1.-nv,3.);
        outgoingLight+=rimC*fr*(.35+.65*clamp(normal.y*.5+.6,0.,1.))*(diffuseColor.rgb*.6+(mt==1?.10:mt==7?.02:mt==3||mt==0?.30:.18));
        if(mt==1)outgoingLight+=outgoingLight*vec3(.20,.035,.0)*(1.-nv*.6)+diffuseColor.rgb*vec3(.055,.018,.012);
        if(mt==7){vec3 vn=normalize(normal);float g=max(smoothstep(.965,.985,dot(vn,normalize(vec3(-.34,.40,.85)))),.35*smoothstep(.985,.993,dot(vn,normalize(vec3(.30,-.26,.92)))));outgoingLight+=g*(rimC*.5+.6);}
        #include <opaque_fragment>`);
  };
  return m;
};
export const CM = charMat();

/* ---- binary models ---- */
const TYPES = { u16: Uint16Array, u32: Uint32Array };
export async function bin(name) {
  const r = await fetch(`a/${name}.bin${V}`); if (!r.ok) throw new Error(name);
  let b = await r.arrayBuffer(); const u8 = new Uint8Array(b, 0, 2);
  if (u8[0] === 31 && u8[1] === 139) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(b).getUint32(0, true);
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
    let P;
    if (f.meta.v === 2) { const q = new Int16Array(f.b, f.o + c.pos, c.n * 4), k = f.meta.sc / 32767; P = new Float32Array(c.n * 3); for (let i = 0, j = 0; i < q.length; i += 4) { P[j++] = q[i] * k; P[j++] = q[i + 1] * k; P[j++] = q[i + 2] * k; } }
    else P = new Float32Array(f.b, f.o + c.pos, c.n * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(f.b, f.o + c.nor, c.n * 4), 4, true));
    geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(f.b, f.o + c.col, c.n * 4), 4, true));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(f.b, f.o + c.ji, c.n * 4), 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(f.b, f.o + c.jw, c.n * 4), 4, true));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(f.b, f.o + c.idx, c.ni), 1));
    out[c.name] = () => {
      const bones = {}, list = c.bones.map(b => { const o = new THREE.Bone(); o.name = b[0]; o.position.fromArray(b[2]); bones[b[0]] = o; if (b[1] >= 0) bones[c.bones[b[1]][0]].add(o); return o; });
      const m = new THREE.SkinnedMesh(geo, CM); m.add(list[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(list)); m.frustumCulled = false;
      const rest = {}; for (const b of list) rest[b.name] = b.position.clone();
      const g = new THREE.Group(); g.add(m); const o = { g, m, b: bones, rest, n: c.name }; if (bones.eL) face(o, c.x); return o;
    };
  }
  return out;
}
/* A real face: lids that close over the eyeballs, a jaw, two brows. The older one-piece controls
   (eyes.scale.y, mouth.scale.y, brow.position.y) still work and are translated here. */
function face(o, x) {
  const b = o.b, st = { lid: 1, open: 1, brow: 0, by: b.brow.position.y }, lu = x.lu || [.9, .9], y0 = [b.browL.position.y, b.browR.position.y]; o.st = st;
  const wire = (v, k, set) => { let val = v[k]; Object.defineProperty(v, k, { get: () => val, set: q => { val = q; set(q); }, configurable: true }); };
  const lids = () => { const c = 1 - Math.min(1, Math.max(0, st.lid)); b.lL.rotation.x = c * lu[0] + b.eL.rotation.x * .55 * (1 - c); b.lR.rotation.x = c * lu[1] + b.eR.rotation.x * .55 * (1 - c); };
  wire(b.eyes.scale, 'y', v => { st.lid = v; lids(); });
  const mo = mouth(o), jaw = v => { b.jaw.rotation.x = v; mo.visible = v > .035; mo.scale.y = Math.min(1, v / .22); };
  wire(b.mouth.scale, 'y', v => jaw(Math.min(.24, Math.max(-.01, (v - 1) * .11))));
  wire(b.brow.position, 'y', v => { const d = Math.max(-.008, Math.min(.012, v - st.by)); b.browL.position.y = y0[0] + d; b.browR.position.y = y0[1] + d; });
  o.look = (yaw, pitch) => { yaw = clamp(yaw, -.5, .5); pitch = clamp(pitch, -.35, .35); b.eL.rotation.set(pitch, yaw, 0); b.eR.rotation.set(pitch, yaw, 0); lids(); };
  o.jaw = jaw;
}
/* The inside of an open mouth: dark, a clean row of teeth, a tongue. Bent to follow that face. */
const MO = new WeakMap(); let MM = null;
function mouth(o) {
  const g0 = o.m.geometry, m = o.rest.mouth, H = new THREE.Vector3(); let geo = MO.get(g0);
  if (!geo) {
    for (let q = o.b.head; q && q.isBone; q = q.parent) H.add(o.rest[q.name]);
    const y0 = H.y + m.y, z = x => { let r = -9; for (const s of [1, -1]) r = Math.max(r, near(g0, s * x, y0 - .012, .009)); return r; };
    const zc = z(0), zs = Math.min(zc, z(.030)), k = (zc - zs) / 9e-4, W = .036, N = 18, P = [], C = [], I = [], rows = [0, .26, .31, .66, .76, 1];
    const col = [[.44, .39, .32], [.52, .47, .39], [.05, .008, .012], [.07, .01, .014], [.24, .04, .042], [.17, .026, .03]];
    for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, x = u * W, e = Math.sqrt(Math.max(0, 1 - u * u)); rows.forEach((r, j) => { P.push(x, .0035 * e - r * (.033 * e), zc - H.z - k * x * x + .0012 - r * .003); C.push(...col[j]); }); }
    const n = rows.length; for (let i = 0; i < N; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I); MO.set(g0, geo);
  }
  MM ||= new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const e = new THREE.Mesh(geo, MM); e.position.set(0, m.y, 0); e.visible = false; o.b.head.add(e); return e;
}
function near(g, x, y, r) { const p = g.attributes.position, v = new THREE.Vector3(); let z = -9; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (Math.abs(v.x - x) < r && Math.abs(v.y - y) < r && v.z > z) z = v.z; } return z; }
/* fur grown in shells over the furry parts of a character */
export function fur(c, n = 8, len = .034) {
  const g0 = c.m.geometry, ix = g0.index.array, al = g0.attributes.color.array, keep = []; for (let i = 0; i < ix.length; i += 3) if (al[ix[i] * 4 + 3] < 12 || al[ix[i + 1] * 4 + 3] < 12) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  const g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(keep);
  for (let i = 1; i <= n; i++) {
    const h = i / n, m = charMat(), base = m.onBeforeCompile; m.customProgramCacheKey = () => 'fur';
    m.onBeforeCompile = s => { base(s); s.uniforms.fh = { value: h }; s.uniforms.fl = { value: len };
      s.vertexShader = s.vertexShader.replace('varying vec3 vB,', 'uniform float fh,fl;varying vec3 vB,').replace('vB=position;', 'float fk=fl*(1.-.45*smoothstep(.45,.75,color.g))*(1.-min(1.,color.a*21.25));transformed+=normal*.0005+normal*fh*fk+vec3(0.,-.55,.06)*fh*fh*fk;vB=position;');
      s.fragmentShader = s.fragmentShader.replace('uniform vec3 rimC;', 'uniform vec3 rimC;uniform float fh;').replace('#include <color_fragment>', '#include <color_fragment>').replace('nearK=1.', 'float st=ns(vB*430.)*.72+ns(vB*120.)*.28;if(st<.30+fh*.42)discard;diffuseColor.rgb*=.50+.72*fh+.18*ns(vB*90.);nearK=1.'); };
    const q = new THREE.SkinnedMesh(g, m); q.bind(c.m.skeleton, c.m.bindMatrix); q.frustumCulled = false; q.userData.nomirror = true; q.userData.fur = i; c.g.add(q);
  }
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
