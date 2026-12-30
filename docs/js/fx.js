// The lens: bloom, a colour grade per stop, vignette, grain, soft backgrounds on close shots, a smear at speed.
// The scene is drawn into a target that holds the same display values the screen would get, so with every knob at zero the picture is unchanged.
import { THREE, lerp, clamp, ss } from './core.js';

/* One look per place. lift/gamma/gain work on display values; hi = glow strength, th = where glow starts, con = contrast, sat = colour, vig = dark corners. */
const N = { lift: [0, 0, 0], gam: [1, 1, 1], gain: [1, 1, 1], sat: 1.04, con: .07, hi: .55, th: .80, vig: .26, dof: [1.5, 3.6] };
const look = o => ({ ...N, ...o });
export const GRADE = {
  door: look({ lift: [-.004, .002, .020], gam: [1, 1, 1.03], gain: [1.03, 1.01, 1], hi: .48, th: .78, vig: .34 }),
  car: look({ lift: [.002, .006, .014], gain: [1.02, 1, .97], hi: .42, th: .84, vig: .32, con: .12 }),
  home: look({ dof: [3.6, 6.8], lift: [-.002, .002, .020], gam: [1.02, 1, .98], gain: [1.07, 1.04, .98], hi: .55, th: .84 }),
  radiohead: look({ lift: [.004, -.004, .022], gam: [1.03, .98, 1.02], gain: [1.04, .98, .98], hi: .44, th: .80, vig: .30, con: .10 }),
  vi: look({ lift: [-.004, .008, .016], gam: [1.03, 1, 1], gain: [1.04, 1, .97], hi: .60, th: .80 }),
  checkmate: look({ lift: [.006, -.002, .006], gam: [1, .985, .985], gain: [1.02, .985, .965], hi: .34, th: .90, con: .12, vig: .32 }),
  legal: look({ lift: [.006, .002, .008], gam: [1.03, 1, .96], gain: [1.05, 1, .92], hi: .50, th: .78, vig: .34 }),
  nova: look({ lift: [.004, 0, .010], gam: [1, .99, 1], gain: [1.01, .985, .985], hi: .30, th: .92, sat: 1.06, con: .12, vig: .22 }),
  kino: look({ lift: [.006, -.002, .008], gam: [1.03, 1, .98], gain: [1.05, 1, .95], hi: .56, th: .76, vig: .36, con: .10 }),
  pulse: look({ lift: [-.004, .004, .026], gam: [.98, 1.01, 1.03], gain: [.98, 1.01, 1.04], hi: .58, th: .74, vig: .32 }),
  texture: look({ lift: [.006, -.002, .016], gam: [1.01, .985, 1.02], gain: [1.02, .98, 1.02], hi: .44, th: .84 }),
  signal: look({ lift: [-.002, .004, .022], gam: [1.03, 1, .99], gain: [1.05, 1, .95], hi: .60, th: .74, vig: .34, con: .10 })
};

const VS = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const mat = (fs, un, o) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const FINAL = `
uniform sampler2D t,bl,bk,dp,mk;uniform vec3 li,ga,gn;uniform vec4 k;uniform vec4 q;uniform vec2 sp,px,ff,dof;uniform float time;varying vec2 u;
float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){
  ivec2 ip=ivec2(gl_FragCoord.xy);vec3 c;vec2 e=u-.5;float ed=dot(e,e);
#ifdef RICH
  if(sp.x>.003){ float w=sp.x*smoothstep(.05,.45,ed);vec2 d=vec2(.015*w*sp.y,0.);vec2 s=e*w*.007;
    float j=h(gl_FragCoord.xy)-.5;c=vec3(0.);
    for(int i=0;i<6;i++){vec2 o=u+d*((float(i)+j)/5.-.5);c+=vec3(texture2D(t,o+s).r,texture2D(t,o).g,texture2D(t,o-s).b);}c/=6.;
  } else c=texelFetch(t,ip,0).rgb;
  if(dof.y>.0){ float z=texelFetch(dp,ip,0).x;z=ff.x*ff.y/(ff.y-z*(ff.y-ff.x));float a=smoothstep(dof.x,dof.y,z)*(1.-texture2D(mk,u).r);vec4 b=texture2D(bk,u);if(a>.002&&b.a>.002)c=mix(c,b.rgb/b.a,smoothstep(.0,.55,a)); }
#else
  c=texelFetch(t,ip,0).rgb;
#endif
  c=min(c,1.);vec3 g=texture2D(bl,u).rgb*k.x;c=sqrt(1.-(1.-c*c)*(1.-min(g/(1.+g*.6),.9)));
  c=pow(max(c*gn+li*(1.-c),0.),ga);c=mix(c,c*c*(3.-2.*c),k.y);float l=dot(c,vec3(.25,.65,.10));c=mix(vec3(l),c,k.z);
  vec2 v=e*vec2(min(q.x,1.35),min(1./q.x,1.35)*1.0);c*=1.-k.w*smoothstep(.10,.62,dot(v,v)*1.15);
  c+=(h(gl_FragCoord.xy+fract(time*7.13)*413.)-.5)*q.y*(1.1-.8*l);
  gl_FragColor=vec4(c,1.);}`;

export const SIGNS = 3; // layer of everything with writing on it
export function lens(R) {
  const E = R.extensions, HF = E.has('EXT_color_buffer_float') || E.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new THREE.Mesh(tri, null), S = new THREE.Scene(), C = new THREE.Camera(); quad.frustumCulled = false; S.add(quad); S.matrixWorldAutoUpdate = false;
  const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(S, C); };
  const v2 = () => ({ value: new THREE.Vector2() }), tx = () => ({ value: null });
  const FU = { t: tx(), bl: tx(), bk: tx(), dp: tx(), mk: tx(), li: { value: new THREE.Vector3() }, ga: { value: new THREE.Vector3(1, 1, 1) }, gn: { value: new THREE.Vector3(1, 1, 1) }, k: { value: new THREE.Vector4() }, q: { value: new THREE.Vector4(1, .022, 0, 0) }, sp: v2(), px: v2(), ff: { value: new THREE.Vector2(.08, 80) }, dof: v2(), time: { value: 0 } };
  const cheap = mat(FINAL, FU), rich = mat(FINAL, FU, { defines: { RICH: 1 } });
  // bright parts only, four soft taps over a 4x4 block; a lone hot pixel counts less so nothing sparkles
  const PU = { t: tx(), p: v2(), th: { value: .8 } };
  const pre = mat('uniform sampler2D t;uniform vec2 p;uniform float th;varying vec2 u;vec4 f(vec2 o){vec3 c=min(texture2D(t,u+o*p).rgb,1.);float m=max(c.r,max(c.g,c.b)),w=smoothstep(th,1.02,m);float k=1./(1.+m*w);return vec4(c*c*w*k,k);}void main(){vec4 s=f(vec2(-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.));gl_FragColor=vec4(s.rgb/s.a,1.);}', PU);
  const DU = { t: tx(), p: v2() };
  const down = mat('uniform sampler2D t;uniform vec2 p;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb*4.+texture2D(t,u-p).rgb+texture2D(t,u+p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/8.,1.);}', DU);
  const UU = { t: tx(), p: v2(), k: { value: 1 } };
  const up = mat('uniform sampler2D t;uniform vec2 p;uniform float k;varying vec2 u;void main(){vec3 c=texture2D(t,u+vec2(-2.*p.x,0.)).rgb+texture2D(t,u+vec2(2.*p.x,0.)).rgb+texture2D(t,u+vec2(0.,2.*p.y)).rgb+texture2D(t,u+vec2(0.,-2.*p.y)).rgb+2.*(texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb);gl_FragColor=vec4(c*k/12.,1.);}', UU, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  // the far part of the picture alone, so sharp people never bleed into it
  const BU = { t: tx(), d: tx(), mk: FU.mk, p: v2(), ff: FU.ff, dof: FU.dof };
  const far = mat('uniform sampler2D t,d,mk;uniform vec2 p,ff,dof;varying vec2 u;vec4 f(vec2 o){vec2 q=u+o*p;float z=texture2D(d,q).x;z=ff.x*ff.y/(ff.y-z*(ff.y-ff.x));float a=smoothstep(dof.x,dof.y,z)*(1.-texture2D(mk,q).r);return vec4(min(texture2D(t,q).rgb,1.)*a,a);}void main(){gl_FragColor=(f(vec2(-.75))+f(vec2(.75,-.75))+f(vec2(-.75,.75))+f(vec2(.75)))*.25;}', BU);
  const GU = { t: tx(), p: v2() };
  const disc = mat('uniform sampler2D t;uniform vec2 p;varying vec2 u;void main(){vec4 c=texture2D(t,u);for(int i=1;i<17;i++){float r=sqrt(float(i)/16.),a=float(i)*2.39996;c+=texture2D(t,u+vec2(cos(a),sin(a))*r*p);}gl_FragColor=c/17.;}', GU);

  // signs stay readable: they are drawn once more, white, as a mask the blur keeps out of
  const white = new THREE.MeshBasicMaterial({ color: '#fff', side: 2, toneMapped: false, depthTest: false, depthWrite: false });
  let rt = null, B = [], bk = [], mk = null, w = 0, h = 0, tier = -1; const sz = new THREE.Vector2();
  const small = (a, b, type) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(a)), Math.max(2, Math.round(b)), { type, depthBuffer: false, samples: 0, generateMipmaps: false });
  function free() { rt?.depthTexture?.dispose(); [rt, mk, ...B, ...bk].forEach(x => x?.dispose()); rt = mk = null; B = []; bk = []; }
  function build(t) {
    free(); tier = t; w = sz.x; h = sz.y; if (t < 1) return;
    rt = new THREE.WebGLRenderTarget(w, h, { samples: t > 1 ? 4 : 2, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.SRGBColorSpace, generateMipmaps: false });
    rt.texture.internalFormat = 'RGBA8'; rt.isXRRenderTarget = true; // three then writes finished sRGB values into it, exactly as it does for the screen
    if (t > 1) { rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); for (let i = 0; i < 2; i++) bk.push(small(w / 2, h / 2, HF)); mk = small(w / 2, h / 2, THREE.UnsignedByteType); }
    const n = t > 1 ? 5 : 3, s0 = t > 1 ? 4 : 6; for (let i = 0; i < n; i++) B.push(small(w / s0 / 2 ** i, h / s0 / 2 ** i, HF));
  }
  /* the look now, sliding toward the look wanted */
  const now = structuredClone(GRADE.door); let to = GRADE.door;
  const go = (a, b, k) => { for (const n of ['lift', 'gam', 'gain', 'dof']) for (let i = 0; i < a[n].length; i++) a[n][i] = lerp(a[n][i], b[n][i], k); for (const n of ['sat', 'con', 'hi', 'th', 'vig']) a[n] = lerp(a[n], b[n], k); };
  return {
    now,
    /* s: { id, k: blend 0..1, time, speed 0..1, dir, close 0..1, focus: metres, tier } */
    render(scene, cam, s) {
      to = GRADE[s.id] || GRADE.car; go(now, to, s.k); R.getDrawingBufferSize(sz);
      if (s.tier < 1) { if (rt) free(); tier = 0; R.setRenderTarget(null); R.render(scene, cam); return; }
      if (s.tier !== tier || w !== sz.x || h !== sz.y || !rt) build(s.tier);
      const soft = tier > 1 && s.close > .02; if (rt.depthTexture) rt.resolveDepthBuffer = soft;
      R.setRenderTarget(rt); R.render(scene, cam); const ac = R.autoClear; R.autoClear = false;
      PU.t.value = rt.texture; PU.p.value.set(tier > 1 ? 1 / w : 1.5 / w, tier > 1 ? 1 / h : 1.5 / h); PU.th.value = now.th; pass(pre, B[0]);
      for (let i = 1; i < B.length; i++) { DU.t.value = B[i - 1].texture; DU.p.value.set(1 / B[i - 1].width, 1 / B[i - 1].height); pass(down, B[i]); }
      for (let i = B.length - 1; i > 0; i--) { UU.t.value = B[i].texture; UU.p.value.set(.5 / B[i].width, .5 / B[i].height); UU.k.value = .92; pass(up, B[i - 1]); }
      if (soft) {
        FU.ff.value.set(cam.near, cam.far); FU.dof.value.set(s.focus + now.dof[0], s.focus + now.dof[1] + (1 - s.close) * 30);
        { const bg = scene.background, L = cam.layers.mask; scene.background = null; scene.overrideMaterial = white; cam.layers.set(SIGNS); R.setRenderTarget(mk); R.setClearColor(0, 1); R.clear(); R.render(scene, cam); scene.background = bg; scene.overrideMaterial = null; cam.layers.mask = L; FU.mk.value = mk.texture; }
        BU.t.value = rt.texture; BU.d.value = rt.depthTexture; BU.p.value.set(1 / w, 1 / h); pass(far, bk[0]);
        const r = .0046 * s.close; GU.t.value = bk[0].texture; GU.p.value.set(r * h / w, r); pass(disc, bk[1]); FU.bk.value = bk[1].texture; FU.dp.value = rt.depthTexture;
      } else FU.dof.value.set(0, 0);
      FU.t.value = rt.texture; FU.bl.value = B[0].texture; FU.li.value.fromArray(now.lift); FU.gn.value.fromArray(now.gain); FU.ga.value.set(1 / (now.gam[0] * 1.03), 1 / (now.gam[1] * 1.03), 1 / (now.gam[2] * 1.03));
      FU.k.value.set(now.hi * (tier > 1 ? .34 : .50), now.con, now.sat, now.vig); FU.q.value.x = w / h; FU.time.value = s.time % 60; FU.sp.value.set(tier > 1 ? clamp(s.speed) : 0, s.dir || 1); FU.px.value.set(1 / w, 1 / h);
      pass(tier > 1 ? rich : cheap, null); R.autoClear = ac;
    },
    flat(v = true) { for (const k in GRADE) Object.assign(GRADE[k], v ? { lift: [0, 0, 0], gam: [1, 1, 1], gain: [1, 1, 1], sat: 1, con: 0, hi: 0, vig: 0 } : {}); FU.q.value.y = v ? 0 : .022; },
    dispose: free
  };
}

/* The hero light of each stop: soft shafts from the room's own source, drawn behind the people.
   [from x,y,z,  to x,y,z,  width there, width here, colour, strength];  haze: [centre x,y,z, width, height, colour, strength] */
export const HERO = {
  door: { s: [[-2.55, 5.2, 4.1, -2.2, 0, 3.6, .2, 1.7, '#ffe0a0', .26], [2.55, 5.2, 4.1, 2.2, 0, 3.6, .2, 1.7, '#ffe0a0', .26]], h: [[0, .3, 3.5, 11, 1.8, '#6f8cff', .10]] },
  home: { s: [[-2.45, 4.0, -4.9, -2.1, 0, -5.2, .3, 1.8, '#ffd88c', .48], [2.45, 4.0, -4.9, 2.1, 0, -5.2, .3, 1.8, '#ffd88c', .48]], h: [[0, .6, -5.5, 9, 2.2, '#ffc46a', .16]] },
  radiohead: { s: [], h: [[0, .9, -6.2, 10, 2.8, '#ff5a3a', .30], [0, .2, -3.0, 9, .9, '#7f8cff', .12]] },
  vi: { s: [[.1, 2.0, -6.0, -2.3, 0, -5.0, .3, 1.2, '#ffb27a', .42], [.1, 2.0, -6.0, 2.3, 0, -5.0, .3, 1.2, '#ffb27a', .42], [-3.7, 3.3, -6.2, -2.5, 0, -5.0, .8, 1.5, '#ff9ac0', .40], [3.7, 3.3, -6.2, 2.5, 0, -5.0, .8, 1.5, '#ff9ac0', .40]], h: [[0, 1.2, -6.6, 11, 1.8, '#ffb07a', .30]] },
  checkmate: { s: [[-3.3, 5.0, -5.6, -2.7, 0, -5.9, .3, 1.5, '#fff0e0', .22], [3.3, 5.0, -5.6, 2.7, 0, -5.9, .3, 1.5, '#fff0e0', .30]], h: [[0, .7, -6.2, 9, 2, '#ff6a58', .20]] },
  legal: { s: [[.5, 3.5, -6.6, -2.6, 0, -5.4, .7, 1.1, '#ffd884', .50], [1.2, 3.3, -6.6, -1.2, 0, -5.4, .5, .8, '#ffe2a0', .40], [0, 3.7, -6.6, -4.2, 0, -5.4, .6, 1.4, '#ffc870', .36]], h: [[0, .6, -5.6, 9, 1.8, '#ffb860', .16]] },
  nova: { s: [[-3.6, 4.9, -5.9, -.6, 0, -6.2, .35, 1.5, '#fff0c8', .26], [-2.6, 4.9, -5.9, .8, 0, -6.2, .2, .9, '#fff0c8', .20]], h: [[0, .5, -6, 9, 1.6, '#ffd0dc', .12]] },
  kino: { s: [[0, 2.7, -6.2, -3.9, 1.5, -5.3, .7, 1.9, '#ffce86', .46], [0, 2.7, -6.2, 3.9, 1.5, -5.3, .7, 1.9, '#ffce86', .46], [0, 2.9, -6.2, -4.4, 3.5, -5.5, .5, 1.2, '#ffb45a', .34], [0, 2.9, -6.2, 4.4, 3.5, -5.5, .5, 1.2, '#ffb45a', .34]], h: [[0, .8, -5.6, 9, 1.8, '#ff7a50', .18]] },
  pulse: { s: [[-3.0, 5.2, -6.0, -2.5, 0, -5.6, .2, 1.4, '#3f8cff', .42], [3.0, 5.2, -6.0, 2.5, 0, -5.6, .2, 1.4, '#3f8cff', .42]], h: [[0, .5, -6, 10, 1.7, '#3aa0ff', .30]] },
  texture: { s: [[-3.0, 4.7, -6.0, -1.8, 0, -6.1, .25, 1.6, '#ffb4f2', .34], [3.1, 4.7, -6.0, 2.4, 0, -6.1, .25, 1.4, '#d7a4ff', .34]], h: [[0, .5, -6, 9, 1.6, '#ff9ae8', .20]] },
  signal: { s: [[-2.85, 2.5, -5.3, -.9, 0, -5.9, .34, 1.9, '#ffe0a0', .80], [3.5, 2.5, -5.3, 1.6, 0, -5.9, .34, 1.9, '#ffe0a0', .80]], h: [[0, .9, -8.5, 9, 2.6, '#ff9a5a', .45]] }
};
export function hero(id) {
  const T = HERO[id]; if (!T) return null; const P = [], U = [], C = [], I = [], c = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Vector3(), eye = new THREE.Vector3(0, 1.7, id === 'door' ? 9 : 0); let n = 0;
  const q = (v, kind, col, op) => { c.set(col).convertLinearToSRGB(); v.forEach((p, i) => { P.push(p.x, p.y, p.z); U.push(i === 1 || i === 2 ? 1 : -1, i > 1 ? 1 : 0, kind, n * 1.7); C.push(c.r * op, c.g * op, c.b * op); }); I.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3); n++; };
  for (const [x, y, z, X, Y, Z, w, W, col, op] of T.s) { a.set(x, y, z); b.set(X, Y, Z); d.subVectors(b, a); e.copy(eye).sub(a).cross(d).normalize(); q([a.clone().addScaledVector(e, -w / 2), a.clone().addScaledVector(e, w / 2), b.clone().addScaledVector(e, W / 2), b.clone().addScaledVector(e, -W / 2)], 0, col, op); }
  for (const [x, y, z, w, h, col, op] of T.h || []) q([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => new THREE.Vector3(x + i * w / 2, y + j * h / 2, z)), 1, col, op);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(U, 4)); g.setAttribute('c', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 } },
    vertexShader: 'attribute vec4 q;attribute vec3 c;varying vec4 w;varying vec3 l,p;void main(){w=q;l=c;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,k;varying vec4 w;varying vec3 l,p;
      float h(vec2 a){return fract(sin(dot(a,vec2(12.98,78.23)))*43758.5);}float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      void main(){float x=1.-w.x*w.x,a,s=w.y;float fog=.55+.45*n(p.xy*vec2(.9,1.6)+vec2(t*.07+w.w,-t*.05))+.35*n(p.xy*2.7+vec2(-t*.11,t*.06));
        if(w.z<.5){float r=.72+.28*n(vec2(w.x*3.4+w.w+t*.05,t*.12));a=x*x*r*smoothstep(0.,.05,s)*pow(1.-s,.85)*(.62+.38*fog);}
        else {float y=1.-(s*2.-1.)*(s*2.-1.);a=x*x*y*y*fog;}
        gl_FragColor=vec4(l*a*k,1.);}` }));
  m.frustumCulled = false; m.userData.nomirror = true; m.renderOrder = 2; m.tick = v => { m.material.uniforms.t.value = v % 1000; }; return m;
}

/* How the camera comes in as the doors open: where it starts from, measured from the finished shot.
   [x, y, z,  look x, look y, look z,  field of view] */
export const CRANE = {
  door: [0, .10, 1.5, 0, .28, 0, 0], home: [0, .22, .70, 0, .75, 0, 3], radiohead: [.75, -.30, .32, .2, .60, 0, 3], vi: [-.45, .20, .65, .5, .45, 0, 2], checkmate: [.40, .26, .60, -.4, -.45, 0, 3],
  legal: [.55, .05, .70, -.3, .70, 0, 2], nova: [-.50, -.10, .65, .5, .35, 0, 2], kino: [0, -.45, .60, 0, .60, 0, 4], pulse: [.45, .20, .65, -.5, .45, 0, 2], texture: [-.45, -.25, .65, .4, .55, 0, 2], signal: [.30, -.50, .75, -.2, .60, 0, 3]
};
