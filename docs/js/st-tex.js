import { THREE, room, cast, motes, glow, sign, font, rr, lerp, ss, loop, clamp, ease } from './core.js';
import { kit, G, card, put } from './props.js';
import { reach, hand, stand, alive, rot } from './rig.js';
const D = 14, NX = 7, NY = 4, S = .70, N = NX * NY;
/* each tile is its own patch of tissue: nuclei, fibres and stain drawn from three numbers */
const TISSUE = `float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}vec2 h2(vec2 p){return vec2(h1(p),h1(p+19.7));}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
vec3 tissue(vec2 u,float cls,float seed){float sc=cls<.5?7.:cls<1.5?4.2:11.;vec2 p=u*sc+seed*17.;if(cls>.5&&cls<1.5){float a=seed*2.;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;p*=vec2(.55,1.9);p.y+=1.2*ns(p*.8);}
 vec2 i=floor(p),f=fract(p);float d=9.,e=9.;vec2 id=i;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=h2(i+g)*.7+.15;float q=length(g+o-f);if(q<d){e=d;d=q;id=i+g;}else e=min(e,q);}
 vec3 A=cls<.5?vec3(.96,.60,.77):cls<1.5?vec3(.93,.45,.60):vec3(.80,.66,.94),B=cls<.5?vec3(.42,.14,.55):cls<1.5?vec3(.55,.12,.38):vec3(.27,.16,.60);
 vec3 c=mix(A,vec3(1.,.90,.95),.45*ns(p*1.7));c=mix(c,A*.72,smoothstep(.16,.02,e-d)*.8);float r=.24+.10*h1(id);c=mix(c,B,smoothstep(r,r-.07,d));c=mix(c,B*.6,smoothstep(.09,.03,length(vec2(d,.0)))*.8);if(cls<.5&&h1(id+3.)>.80)c=mix(c,vec3(1.,.95,.97),smoothstep(.5,.42,d));return c;}`;
export const tex = {
  id: 'texture', name: 'Texture Retrieval', short: 'Texture',
  light: { sky: '#fff0fa', ground: '#b56aa8', hemi: 1.45, key: '#fff6f0', kp: 2.4, kd: [2, 5, 4], back: '#e79aff', bp: 2.6, bd: [-1, 3, -6], rim: '#ffd6f2', gloss: .8 },
  shots: [{ l: [0, 1.75, -.45, 0, 1.95, -5.4, 54], p: [-.02, 1.75, .3, .02, 1.90, -5.2, 67] }, { l: [-0.15, 1.52, -2.15, -1.12, 1.32, -4.4, 48], p: [-0.45, 1.5, -2.2, -0.68, 1.18, -4.35, 56] }],
  async build({ g, floorMat }) {
    const [r, C] = await Promise.all([room('tex', floorMat), cast('c_tex')]); g.add(r.g);
    const m = C.dana(); g.add(m.g); put(m.g, -.62, 0, -4.35, 0, .12);
    const cls = [], seed = [], sel = [], rnd = i => (Math.sin(i * 91.7 + 3.1) * 43758.5453) % 1; for (let i = 0; i < N; i++) { cls.push(i < 10 ? 0 : i < 19 ? 1 : 2); seed.push(Math.abs(rnd(i)) * 9 + i); }
    const mk = (geo, n) => { geo.setAttribute('ac', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); geo.setAttribute('as', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); geo.setAttribute('ah', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); return geo; };
    const mat = new THREE.ShaderMaterial({ vertexShader: 'attribute float ac,as,ah;varying vec2 u;varying float c,s,h;void main(){u=uv;c=ac;s=as;h=ah;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: `precision highp float;varying vec2 u;varying float c,s,h;${TISSUE}void main(){vec2 q=abs(u-.5);float e=max(q.x,q.y);vec3 k=tissue(u,c,s);k=mix(k,k*.38,clamp(-h,0.,1.));float b=smoothstep(.455,.462,e);k=mix(k,mix(vec3(.98,.95,1.),vec3(1.,.80,.25),step(.5,h)),b);gl_FragColor=vec4(k,1.);}` });
    const T = new THREE.InstancedMesh(mk(new THREE.PlaneGeometry(.62, .62), N), mat, N); T.frustumCulled = false; g.add(T); const ac = T.geometry.attributes.ac, as = T.geometry.attributes.as, ah = T.geometry.attributes.ah; for (let i = 0; i < N; i++) { ac.array[i] = cls[i]; as.array[i] = seed[i]; }
    const Q = new THREE.InstancedMesh(mk(new THREE.PlaneGeometry(.30, .30), 1), mat, 1); Q.frustumCulled = false; Q.setMatrixAt(0, new THREE.Matrix4()); Q.geometry.attributes.as.array[0] = 4.4; Q.geometry.attributes.ah.array[0] = 1;
    const slide = new THREE.Group(); slide.add(kit([[G.box(.335, .335, .014), '#f7f0ff', 0, 0, -.009]]), Q); m.b.Rha.add(slide);
    const shuf = [...Array(N).keys()].sort((a, b) => rnd(a + 50) - rnd(b + 50)), rankOf = (qc) => { const o = [...Array(N).keys()].sort((a, b) => ((cls[a] - qc + 3) % 3) * 100 + Math.abs(rnd(a + 7)) * 9 - ((cls[b] - qc + 3) % 3) * 100 - Math.abs(rnd(b + 7)) * 9), k = []; o.forEach((i, n) => k[i] = n); return k; };
    const cell = n => [(n % NX - (NX - 1) / 2) * (S + .07), 3.66 - Math.floor(n / NX) * (S + .07)], d = new THREE.Object3D(); let rank = rankOf(0), qc = -1;
    const name = sign(2.7, .66, 300, (x, w, h) => { x.fillStyle = '#241433'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff9ccb'; x.beginPath(); x.arc(.34, h / 2, .215, 0, 7); x.fill(); x.fillStyle = '#241433'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(800, .31); x.fillText('8', .34, h / 2 + .018); x.textAlign = 'left'; x.fillStyle = '#ffeef8'; x.font = font(800, .262); x.fillText('Texture Retrieval', .65, h / 2 + .012); }); g.add(put(name, 0, 3.78, -5.225));
    const lab = card(1.06, .32, (x, w, h, k = 0) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#3a1550'; x.font = font(800, .115); x.fillText(k ? 'Closest first' : 'Comparing by χ²', w / 2, h / 2 + .006); }, 420, '#fff5fb', '#c93a86'); g.add(lab); let lk = -1;
    const gl = glow('#fff0c0', 1.5, .7); gl.position.set(1.25, .62, -5.2); g.add(gl); const dust = motes(70, [[-4, .3, -7], [4, 4.6, -1]], '#ffe3f4', .05, [.02, .05, 0], .5); g.add(dust);
    return { tick(t, dt, s) {
      const n = Math.floor((t + 1) / D), q = loop(t + 1, D), W = s.asp >= 1; if (n % 3 !== qc) { qc = ((n % 3) + 3) % 3; rank = rankOf(qc); Q.geometry.attributes.ac.array[0] = qc; Q.geometry.attributes.ac.needsUpdate = true; }
      const scan = clamp((q - 1.6) / 2.4) * N, res = ss(6.2, 6.8, q) * (1 - ss(12.2, 12.8, q));
      for (let i = 0; i < N; i++) { const del = (i % 9) * .05, u = ease(clamp((q - 4.1 - del) / 1.5)) * (1 - ease(clamp((q - 12.4 - del) / 1.1))), a = cell(shuf[i]), b = cell(rank[i]), arc = Math.sin(u * Math.PI); d.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u) - .1 * arc * 0, -7.38 + arc * (.5 + (i % 5) * .22)); d.rotation.set(0, arc * .5 * (i % 2 ? 1 : -1), arc * .25 * (i % 3 - 1)); const on = Math.abs(scan - shuf[i]) < 1.6 && q < 4.1 ? 1 : 0, top = rank[i] < 5 ? res : 0; d.scale.setScalar(1 + .06 * on + .05 * top); d.updateMatrix(); T.setMatrixAt(i, d.matrix); ah.array[i] = on ? 1 : rank[i] < 5 ? (top > .5 ? 1 : 0) : -.75 * res * clamp((rank[i] - 4) / 9 + .35); } T.instanceMatrix.needsUpdate = true; ah.needsUpdate = true;
      { const c = m, up = ss(.3, .9, q) * (1 - ss(3.8, 4.4, q)), look = ss(4.2, 4.9, q) * (1 - ss(11.4, 12.2, q)), joy = ss(6.4, 6.9, q) * (1 - ss(9, 9.6, q)); stand(c, .09, .02, -.02, .012 + .006 * Math.sin(t * 1.6)); alive(c, t); rot(c.b.spine, 0, -.35 * look, 0); rot(c.b.head, .06 * up - .16 * look, -.18 * up - .85 * look + .55 * joy, .05 * Math.sin(t * .8)); reach(c, 'R', lerp(-.30, -.36, up), lerp(1.02, 1.42, up), lerp(.24, .26, up), -1, -.7, 0); hand(c, 'R', lerp(-.7, -.25, up), 0, .1); put(slide, .0, -.20, .05, .18, .1, 0); slide.rotation.x = .1; slide.rotation.z = Math.PI; reach(c, 'L', lerp(.24, .52, look), lerp(.82, 1.52, look), lerp(.12, .02, look), 1, -.5, -.2); hand(c, 'L', lerp(0, -.3, look), 0, lerp(.1, 2.3, look)); c.b.mouth.scale.set(1 + .25 * joy, 1 + 1.3 * joy, 1); c.b.brow.position.y = c.rest.brow.y + .010 * joy; }
      r.nodes.tur.rotation.y = (Math.floor(t / 3.5) + ease(clamp((loop(t, 3.5) - 2.6) / .9))) * Math.PI / 2; gl.material.opacity = .55 + .12 * Math.sin(t * 2);
      const v = ss(1.5, 1.9, q) * (1 - ss(11.6, 12, q)), k = q > 5.8 ? 1 : 0; lab.visible = v > .01 && !(s.shot && !W); lab.position.set(W ? -.62 : -.30, 2.02 + .012 * Math.sin(t * 1.5), -4.2); lab.scale.setScalar(Math.max(.001, v * (W ? .92 : .84))); if (k !== lk) { lk = k; lab.redraw(k); }
      dust.tick(t);
    } };
  }
};
