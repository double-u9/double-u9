import { THREE, room, cast, motes, glow, sign, font, rr, lerp, ss, loop, clamp } from './core.js';
import { kit, G, card, put } from './props.js';
import { inHand } from './rig.js';
import { pose, play, over, aim, body, taps, spot, back, boing, bump, rnd } from './extraB.js';
const D = 21, CY = 2.62;
/* --- three friends and one film. a: popcorn in his left hand; b: in her right; c: nothing, so he takes theirs --- */
const S0 = { p: [0, 0, 0, 0], s: [-.05, 0, 0], h: [-.06, 0, 0] };
const TL = [[.100, .815, .285], [-.20, -.02, 1], [-1, 0, -.2], [1, -.7, 0]], TR = [[-.100, .815, .285], [.20, -.02, 1], [1, 0, -.2], [-1, -.7, 0]], up = (q, y, z = 0, x = 0) => [[q[0][0] + x, q[0][1] + y, q[0][2] + z], q[1], q[2], q[3]];
const KR = [[-.150, .665, .30], [.12, -.12, 1], [.05, -1, 0], [-1, -.5, -.2]], KL = [[.150, .665, .30], [-.12, -.12, 1], [-.05, -1, 0], [1, -.5, -.2]];
const A = { };
A.watch = pose({ ...S0, L: TL, R: [[-.045, .985, .300], [.45, -.75, .30], [.25, -.45, -.85], [-1, -.7, 0]], h: [-.02, .04, .05], m: 1.15, w: 1.18, b: .005 });
A.lean = pose({ L: TL, s: [.13, 0, 0], h: [-.12, 0, 0], m: 1.5, w: .95, b: .010, R: [[-.040, 1.03, .315], [.45, -.60, .30], [.25, -.45, -.85], [-1, -.7, 0]] }, A.watch);
A.jump = pose({ L: up(TL, .19, .02, .05), s: [-.22, 0, .04], h: [-.10, -.10, .06], m: 3.0, w: 1.0, b: .017, u: .035, R: [[-.32, 1.22, .28], [-.25, .95, .15], [.3, .1, 1], [-1, -.7, 0]] }, A.watch);
A.hide = pose({ L: up(TL, .30, -.02, -.03), R: [[-.060, 1.20, .190], [.30, .94, -.05], [.15, .05, -1], [-1, -.4, .1]], s: [.02, -.10, -.08], h: [.10, -.10, -.10], m: 2.0, w: 1.25, b: .012, u: .03, e: .55 }, A.watch);
A.laugh = pose({ L: up(TL, .02), R: [[-.105, .93, .235], [.80, .15, .35], [.1, 0, -1], [-1, -.4, 0]], s: [-.10, .14, .05], h: [-.12, .30, .08], m: 2.6, w: 1.35, b: .010, e: .62, k: [.18, 0] }, A.watch);
A.offer = pose({ L: up(TL, .15, .12, -.02), R: KR, s: [.05, 0, 0], h: [-.02, 0, -.12], v: 1, m: 1.75, w: 1.28, b: .012, e: .9 }, A.watch);
const B = {}; B.watch = pose({ ...S0, R: TR, L: [[.045, .985, .300], [-.45, -.75, .30], [-.25, -.45, -.85], [1, -.7, 0]], h: [-.02, 0, -.05], m: 1.15, w: 1.2, b: .005 });
B.lean = pose({ s: [.10, 0, .02], h: [-.10, .04, .06], m: 1.7, w: .95, b: .012, L: [[.050, 1.095, .215], [-.35, .92, -.05], [-.25, .10, -.95], [1, -.6, .1]] }, B.watch);
B.jump = pose({ R: up(TR, .33, .02, -.06), L: [[.34, 1.30, .24], [.25, .95, .15], [-.3, .1, 1], [1, -.7, 0]], s: [-.20, 0, -.03], h: [-.12, .10, -.05], m: 3.2, w: 1.05, b: .018, u: .04 }, B.watch);
B.laugh = pose({ R: up(TR, .05), L: [[.055, 1.10, .205], [-.40, .90, -.05], [-.30, .10, -.95], [1, -.5, .1]], s: [.04, .10, -.04], h: [.06, .42, -.12], m: 2.2, w: 1.35, b: .010, e: .6, k: [.2, 0] }, B.watch);
B.shareC = pose({ R: up(TR, .07, .05, .36), L: KL, s: [0, .16, -.06], h: [.05, .50, -.06], k: [.2, .1], m: 1.5, w: 1.28, b: .008 }, B.watch);
B.hello = pose({ R: up(TR, .02), L: [[.33, 1.38, .24], [.10, 1, .05], [-.1, 0, 1], [1, -.8, 0]], s: [0, 0, .04], h: [-.04, 0, .14], v: 1, m: 1.8, w: 1.3, b: .012, e: .9 }, B.watch);
const C1 = {}; C1.watch = pose({ ...S0, L: [[.30, .650, .27], [0, -.08, 1], [0, -1, 0], [1, -.4, 0]], R: [[-.30, .650, .27], [0, -.08, 1], [0, -1, 0], [-1, -.4, 0]], h: [-.04, -.04, 0], m: 1.12, w: 1.18, b: .004 });
C1.lean = pose({ L: [[.115, .665, .32], [-.12, -.12, 1], [-.05, -1, 0], [1, -.5, -.2]], R: [[-.115, .665, .32], [.12, -.12, 1], [.05, -1, 0], [-1, -.5, -.2]], s: [.20, 0, 0], h: [-.20, 0, 0], m: 1.3, w: .95, b: -.002, e: .85 }, C1.watch);
C1.jump = pose({ L: [[.20, 1.40, .20], [-.15, .98, .1], [-.1, 0, 1], [1, -.4, 0]], R: [[-.20, 1.40, .20], [.15, .98, .1], [.1, 0, 1], [-1, -.4, 0]], s: [-.20, 0, .03], h: [-.12, 0, 0], m: 3.1, b: .017, u: .035 }, C1.watch);
C1.point = pose({ R: [[-.42, 1.08, .40], [-.55, .12, .80], [.2, -.9, .3], [-1, -.5, 0]], L: [[.110, .915, .215], [-.85, .10, .30], [-.1, 0, -1], [1, -.3, 0]], s: [-.02, -.20, .05], h: [-.12, -.55, .06], k: [-.2, 0], m: 2.7, w: 1.35, b: .010, e: .6 }, C1.watch);
C1.steal = pose({ R: [[-.515, 1.075, .34], [-.62, -.62, .30], [.2, -.6, -.6], [-1, .1, 0]], s: [.06, -.10, .16], h: [.02, .30, -.10], k: [.35, 0], m: 1.2, w: 1.25, b: .012 }, C1.watch);
C1.munch = pose({ R: [[-.040, 1.105, .210], [.55, .72, -.12], [.15, -.05, -1], [-1, -.7, 0]], h: [-.05, .10, -.06], v: .8, m: 1.6, w: 1.2, b: .010, e: .85 }, C1.watch);
const waveUp = pose({ L: [[.27, 1.62, .10], [.06, 1, .03], [-.1, 0, 1], [1, -.3, -.1]], R: [[-.27, 1.62, .10], [-.06, 1, .03], [.1, 0, 1], [-1, -.3, -.1]], s: [-.10, 0, 0], h: [-.14, 0, 0], v: .8, m: 2.6, w: 1.3, b: .015, u: .03, e: .85 });
const peek = (P, s, x) => pose({ s: [-.04, .50 * s, .05 * s], h: [-.16, .98 * s, 0], k: [.4 * s, -.1], m: 1.5, w: 1.15, b: .012, ...x }, P);
A.turn = peek(A.watch, 1); B.turn = peek(B.watch, 1); C1.turn = peek(C1.watch, -1);
A.clap = pose({ L: up(TL, .30, .04, .04), R: [[-.20, 1.42, .22], [.05, 1, .05], [.1, 0, 1], [-1, -.5, 0]], s: [-.08, 0, 0], h: [-.06, 0, .08], v: 1, m: 2.5, w: 1.32, b: .013, e: .8 }, A.watch);
C1.clap = pose({ R: [[-.030, 1.02, .34], [.10, .80, .60], [1, 0, -.1], [-1, -.6, 0]], L: [[.030, 1.02, .34], [-.10, .80, .60], [-1, 0, -.1], [1, -.6, 0]], s: [.02, 0, 0], h: [-.08, 0, -.06], v: 1, m: 2.3, w: 1.34, b: .011, e: .75 }, C1.watch);
A.toss = pose({ R: [[-.16, 1.16, .34], [.10, .70, .70], [.1, .7, -.7], [-1, -.8, 0]], s: [-.16, 0, 0], h: [-.42, 0, 0], k: [0, -.2], m: 3.2, w: .95, b: .012 }, A.watch); A.catch = pose({ v: 1, h: [.02, 0, .12], s: [-.04, 0, 0], m: 1.2, w: 1.4, b: .015, e: .85, R: [[-.32, 1.10, .34], [-.05, 1, .10], [1, 0, .1], [-1, -.7, 0]] }, A.watch);
const waveA = pose({ L: up(TL, .62, -.12, .16) }, waveUp), waveB = pose({ R: up(TR, .62, -.12, -.16) }, waveUp);
/* hand to mouth and back: i = where that hand starts in the pose */
const mth = [.030, 1.125, .205, -.55, .72, -.12, -.15, -.05, -1], bite = (o, i, u, s) => { if (u <= 0) return; for (let j = 0; j < 9; j++) { const v = mth[j] * (j % 3 ? 1 : -s); o[i + j] += (v - o[i + j]) * u; } o[39] += .9 * u * u; o[26] += .04 * u; };
const QA = [[.2, A.watch, .8], [5.6, A.lean, 1.1], [8.62, A.jump, .30], [9.75, A.hide, .45], [11.3, A.laugh, .7], [14.6, A.offer, .7], [17.2, A.watch, .8]], QB = [[.1, B.watch, .8], [5.3, B.lean, 1.0], [8.55, B.jump, .28], [10.3, B.laugh, .6], [14.0, B.shareC, .8], [17.4, B.hello, .6], [19.6, B.watch, .8]], QC = [[.3, C1.watch, .8], [6.0, C1.lean, 1.0], [8.66, C1.jump, .30], [10.4, C1.point, .5], [14.2, C1.steal, .8], [16.0, C1.munch, .7], [18.2, C1.watch, .8]];
const bucket = () => { const p = [[G.cyl(.088, .066, .17, 42), '#f7efe0']]; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; p.push([new THREE.CylinderGeometry(.0890, .0670, .168, 3, 1, true, a, .449), '#c8202f']); } for (let i = 0; i < 34; i++) { const q = Math.sqrt((i + .5) / 34), X = Math.sin(i * 2.4) * .070 * q, Z = Math.cos(i * 2.4) * .070 * q, Y = .086 + .032 * (1 - q * q) + .006 * Math.cos(i * 5); for (let k = 0; k < 3; k++) p.push([G.sph(.0105, 6, 4), ['#fff3cf', '#ffe9ae', '#fffaf0'][(i + k) % 3], X + Math.sin(i * 1.7 + k * 2.1) * .0085, Y + Math.cos(i + k * 2.3) * .006, Z + Math.cos(i * 1.7 + k * 2.1) * .0085]); } return kit(p); };
export const kino = {
  id: 'kino', name: 'KINO', short: 'KINO',
  light: { sky: '#ffdcb4', ground: '#7a1420', hemi: 1.15, key: '#cfe0ff', kp: 2.6, kd: [0, 2.6, 5], back: '#ffc56a', bp: 4.2, bd: [0, 3, -6], rim: '#ffd89a', gloss: .5 },
  shots: [{ l: [0, 1.62, -.40, 0, 1.98, -5.2, 54], p: [0, 1.60, .1, 0, 1.96, -5.2, 67] }, { l: [-0.05, 1.42, -2.0, -0.14, 1.24, -4.8, 50], p: [-.1, 1.45, -1.75, -.36, 1.1, -4.8, 66] }],
  async build({ g, floorMat }) {
    const [r, C] = await Promise.all([room('kino', floorMat), cast('c_kino')]); g.add(r.g);
    const a = C.sam(), b = C.lea(), c = C.omar(), P = [a, b, c]; P.forEach((p, i) => { g.add(p.g); put(p.g, (i - 1) * .84, 0, -4.80); }); const bk = [bucket(), bucket()]; inHand(a, 'L', bk[0], .072, .048); inHand(b, 'R', bk[1], .072, .048);
    /* the projector beam comes out of the vault, over their heads, at you */
    const bm = new THREE.Mesh(new THREE.CylinderGeometry(2.35, .55, 9.2, 40, 1, true).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec2 u;varying float d;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'uniform float t,k;varying vec2 u;varying float d;float h(float x){return fract(sin(x*91.7)*431.5);}void main(){float a=u.x*26.,i=floor(a),f=fract(a);float s=mix(h(mod(i,26.)+floor(t*9.)),h(mod(i+1.,26.)+floor(t*9.)),f*f*(3.-2.*f));float o=pow(1.-u.y,1.5)*(.25+.75*s)*smoothstep(.6,2.6,d);vec3 c=mix(vec3(1.,.72,.36),vec3(.62,.78,1.),.35+.35*sin(t*.7+u.x*6.28));gl_FragColor=vec4(c*o*.42*k,1.);}' })); bm.position.set(0, CY - .30, -3.55); bm.rotation.x = .07; bm.userData.nomirror = true; g.add(bm);
    const reel = new THREE.Shape(); reel.absarc(0, 0, .98, 0, Math.PI * 2); for (let i = 0; i < 5; i++) { const h = new THREE.Path(), A = i * 1.2566; h.absarc(Math.cos(A) * .60, Math.sin(A) * .60, .27, 0, Math.PI * 2, true); reel.holes.push(h); } { const h = new THREE.Path(); h.absarc(0, 0, .13, 0, Math.PI * 2, true); reel.holes.push(h); }
    const spin = new THREE.Mesh(new THREE.ShapeGeometry(reel, 28), new THREE.MeshBasicMaterial({ color: '#6e3510', toneMapped: false })); spin.position.set(0, CY, -8.02); g.add(spin);
    const lens = glow('#ffb45a', 5.2, .34); lens.position.set(0, CY, -7.85); g.add(lens);
    const name = sign(2.82, .74, 300, (x, w, h) => { x.fillStyle = '#1a0a0d'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffbf5a'; x.beginPath(); x.arc(.40, h / 2, .225, 0, 7); x.fill(); x.fillStyle = '#4a0f18'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(800, .33); x.fillText('6', .40, h / 2 + .02); x.shadowColor = '#ff8a2a'; x.shadowBlur = 26; x.fillStyle = '#ffe7b4'; x.font = font(800, .60); x.fillText('KINO', w / 2 + .26, h / 2 + .025); }); g.add(put(name, 0, 3.71, -4.83));
    /* chasing bulbs round the marquee */
    const Q = [], nx = 17, ny = 5; for (let i = 0; i < nx; i++) Q.push([lerp(-1.46, 1.46, i / (nx - 1)), 4.13]); for (let i = 1; i < ny; i++) Q.push([1.46, lerp(4.13, 3.29, i / (ny - 1))]); for (let i = 1; i < nx; i++) Q.push([lerp(1.46, -1.46, i / (nx - 1)), 3.29]); for (let i = 1; i < ny - 1; i++) Q.push([-1.46, lerp(3.29, 4.13, i / (ny - 1))]);
    const bl = new THREE.InstancedMesh(new THREE.SphereGeometry(.043, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), Q.length), M = new THREE.Matrix4(), K = new THREE.Color(); Q.forEach(([x, y], i) => { bl.setMatrixAt(i, M.makeTranslation(x, y, -4.77)); bl.setColorAt(i, K.set('#ffd27a')); }); g.add(bl);
    const pop = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.027, 1), new THREE.MeshLambertMaterial({ color: '#fff0c0', emissive: '#6b4a1c' }), 46); pop.frustumCulled = false; g.add(pop);
    const F = ['Title', 'Rating', 'My notes']; const sh2 = card(1.12, .66, (x, w, h, k = [0, 0, 0]) => { x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#ffce7d'; x.font = font(600, .070); x.fillText('Share with Lea', .08, .10); F.forEach((s, i) => { const y = .225 + i * .145; x.fillStyle = '#fff2d9'; x.font = font(800, .092); x.fillText(s, .08, y); const X = w - .30; rr(x, X, y - .048, .20, .096, .048); x.fillStyle = k[i] > .5 ? '#ffb63d' : '#57333a'; x.fill(); x.fillStyle = k[i] > .5 ? '#2a0d12' : '#e8cfc0'; x.beginPath(); x.arc(X + .048 + .104 * k[i], y, .036, 0, 7); x.fill(); }); }, 420, '#2a0d12', '#ffbf5a'); g.add(sh2);
    /* the film: a paper-shadow play of our own. A small sailor goes fishing and catches the moon */
    const film = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.86).translate(0, -.93, 0), new THREE.ShaderMaterial({ transparent: true, uniforms: { T: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec2 p;void main(){p=vec2(position.x,position.y+1.86);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `precision highp float;uniform float T,k;varying vec2 p;
      float s2(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}float cap(vec2 q,vec2 a,vec2 b){vec2 u=q-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.));}mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}float ink(float d){return smoothstep(.007,-.004,d);}
      void main(){float fly=s2(10.2,14.2,T);float pull=s2(5.,5.6,T)*(1.-s2(7.4,8.,T));float line=s2(3.1,3.9,T);
       float sea=.40+.022*sin(p.x*5.+T*1.4)+.012*sin(p.x*11.-T*2.);vec2 B=vec2(mix(-2.1,-.42,s2(.2,2.8,T))+.62*fly,.44+.022*sin(T*1.5)+fly*fly*1.35);float an=.06*sin(T*1.7)-.16*pull*(.8+.2*sin(T*9.))+.05*sin(T*2.)*fly;
       vec2 q=R(an)*(p-B);vec2 tip=B+(p-B)*0.+transpose(R(an))*vec2(.40+.04*pull,.66-.09*pull);
       vec2 M0=vec2(.86,1.34),in1=B+transpose(R(an))*vec2(.27,.25),up1=B+vec2(.10,1.02);float dn=s2(5.3,8.,T);vec2 M=mix(M0,in1,dn)+vec2(.10*sin(T*5.)*sin(dn*3.14),.22*sin(dn*3.14));M=mix(M,up1,s2(9.6,10.8,T));float mr=mix(.23,.17,dn)+.07*s2(9.6,10.8,T);
       vec2 L=vec2(.15,.95);float g=length((p-L)*vec2(.62,1.));vec3 c=mix(vec3(1.,.80,.46),vec3(.86,.30,.14),s2(.15,1.25,g));float night=s2(6.,9.,T);c=mix(c,mix(vec3(.42,.44,.86),vec3(.10,.10,.34),s2(.1,1.3,g)),night*.86);
       c+=.03*sin(p.x*190.)*sin(p.y*190.);
       vec2 gr=fract(p*vec2(4.2,4.6)+.5)-.5,id=floor(p*vec2(4.2,4.6)+.5);float h=fract(sin(dot(id,vec2(12.9,78.2)))*437.5);c+=vec3(1.,.95,.75)*night*step(.55,h)*smoothstep(.10,.0,length(gr-(h-.7)*.5))*(.6+.4*sin(T*3.+h*40.))*step(.75,p.y);
       float dm=length(p-M);c+=vec3(1.,.86,.5)*exp(-max(0.,dm-mr)*6.)*.55;c=mix(c,vec3(1.,.97,.80),smoothstep(.008,-.004,dm-mr));
       vec2 e=(p-M)/mr;float sm=s2(7.8,8.4,T);float eye=min(abs(length(e-vec2(-.34,.10))-.15)+step(.10,e.y)*0.,abs(length(e-vec2(.34,.10))-.15));float lid=step(e.y,.12)*step(abs(e.x),.6);c=mix(c,vec3(.45,.20,.10),smoothstep(.07,.03,eye)*lid*sm);c=mix(c,vec3(.45,.20,.10),smoothstep(.07,.03,abs(length(e-vec2(0.,-.12))-.30))*step(e.y,-.22)*sm);
       vec3 K=mix(vec3(.17,.045,.035),vec3(.03,.025,.09),night);
       float hill=.52+.16*sin(p.x*1.9+2.)+.05*sin(p.x*5.);c=mix(c,mix(c,K,.36),ink(p.y-hill));
       float ln=cap(p,tip,mix(tip,M+vec2(0.,mr*.9),line));if(T>3.1)c=mix(c,K,ink(ln-.004));
       float hull=max(length(q-vec2(0.,.30))-.44,q.y-.13);hull=max(hull,-(length(q-vec2(0.,.62))-.51));float who=min(hull,cap(q,vec2(-.13,.14),vec2(-.12,.34))-.075);who=min(who,length(q-vec2(-.115,.50))-.088);
       vec2 u=q-vec2(-.115,.545);who=min(who,max(abs(u.x)-(.155-u.y*.86),abs(u.y-.055)-.075));who=min(who,cap(q,vec2(-.10,.34),vec2(.05,.34+.04*pull))-.026);who=min(who,cap(q,vec2(.0,.28),vec2(.40+.04*pull,.66-.09*pull))-.010);
       c=mix(c,K,ink(who));
       c=mix(c,mix(K,c,.30),ink(p.y-sea));c=mix(c,K,ink(p.y-(.27+.028*sin(p.x*6.-T*1.7)+.012*abs(sin(p.x*9.+T)))));float gull=min(abs(length((p-vec2(-1.+.12*T,1.42+.05*sin(T)))-vec2(-.06,-.05))-.08),abs(length((p-vec2(-1.+.12*T,1.42+.05*sin(T)))-vec2(.06,-.05))-.08));c=mix(c,K,ink(gull-.007)*step(1.40+.05*sin(T),p.y));
       vec2 bd=abs(p-vec2(0.,.93))-vec2(1.65,.93)+.16;float rd=length(max(bd,0.))-.16;float iris=length((p-B-vec2(.1,.5))*vec2(1.,1.))-mix(5.,0.,s2(14.6,15.6,T));c*=1.-smoothstep(-.02,.01,iris);c*=.92+.08*sin(T*23.)*sin(T*7.);
       float a=smoothstep(.004,-.004,rd);c=mix(c,vec3(.80,.50,.18),smoothstep(-.055,-.05,rd));gl_FragColor=vec4(pow(max(c,0.),vec3(1.7))*k,a);
       #include <colorspace_fragment>
      }` })); film.position.set(0, 3.42, -7.30); film.visible = false; film.renderOrder = 2; g.add(film); const aura = glow('#ffb870', 6.4, 0); aura.position.set(0, 2.5, -7.36); g.add(aura);
    const mats = new Set(); r.g.traverse(o => { if (o.isMesh) for (const k of [].concat(o.material)) mats.add(k); });
    const kern = new THREE.Mesh(pop.geometry, pop.material); kern.visible = false; g.add(kern);
    const oA = pose({}), oB = pose({}), oC = pose({}), T = taps(), seat = { h: .47, spread: .11, fwd: .36 }, V = new THREE.Vector3(), SRC = { a: [-.74, 1.02, -4.45], b: [-.10, 1.02, -4.45], cart: [-2.55, 1.15, -2.9] };
    const tap = [{ o: spot(g, 0, CY, -8), y: 0, r: 1.15, f: () => { if (T.age('film') > 16) T.hit('film', 'whoosh')(); } }, { o: a.g, y: 1.18, r: .34, f: T.hit('me', 'pop') }, { o: b.g, y: 1.05, r: .36, f: T.hit('pop', 'pop') }, { o: c.g, y: 1.05, r: .38, f: T.hit('wave', 'boing') }, { o: spot(g, -2.55, 1.1, -3.05), y: 0, r: .55, f: T.hit('cart', 'pop') }, { o: spot(g, 0, 3.7, -4.8), y: 0, r: .75, f: T.hit('bulb', 'sparkle') }];
    const dust = motes(110, [[-2.2, 1.6, -7.4], [2.2, 4.0, -.8]], '#ffe6b0', .026, [.02, .02, .10], .8); g.add(dust); let lk = '';
    return { tap, tick(t, dt, s) {
      T.set(t); const F = T.age('film'), on = F < 16.4, dim = on ? bump(F, 0, .9, 15, 16.2) : 0, q = loop(t + 1, D), W = s.asp >= 1, fl = .82 + .12 * Math.sin(t * 13) * Math.sin(t * 7.3) + .06 * Math.sin(t * 31), since = s.since ?? 9;
      bm.material.uniforms.t.value = t; bm.material.uniforms.k.value = fl * (W ? 1 : .85) * (1 - .55 * dim); lens.material.opacity = fl * .62 * (1 - dim); lens.scale.setScalar(4.3 + fl * .5); spin.rotation.z = -t * (.8 + 0 * dim); r.nodes.door.rotation.y = .10 + .05 * Math.sin(t * .4) + .10 * boing(F, 9, 2.5);
      for (const k of mats) k.color.setRGB(1 - .62 * dim, 1 - .68 * dim, 1 - .60 * dim);
      film.visible = on && F > .3; if (film.visible) { const u = back((F - .3) / .9, .6) * (1 - ss(15.5, 16.2, F)); film.position.x = s.shot && !W ? -.57 : 0; film.scale.set(W ? 1 : .86, Math.max(.01, u), 1); film.position.y = W ? 3.42 : 3.36; film.material.uniforms.T.value = Math.max(0, F - .9); aura.material.opacity = .42 * dim * (.85 + .15 * fl); } else aura.material.opacity = 0;
      const ba = T.age('bulb'); for (let i = 0; i < Q.length; i++) { if (ba < 3) { const w = (i / Q.length * 3 - ba * 2.4 + 9) % 1; bl.setColorAt(i, K.setHSL((i / Q.length + ba * .6) % 1, .9, .35 + .45 * Math.pow(1 - w, 3))); } else bl.setColorAt(i, K.set((i + Math.floor(t * 7)) % 4 < 2 ? '#fff0c2' : '#a8541c')); } bl.instanceColor.needsUpdate = true; name.rotation.z = .035 * boing(ba, 9, 1.8);
      // the evening: watch, lean in, jump, laugh at each other, pass the popcorn
      play(oA, QA, q, D); play(oB, QB, q, D); play(oC, QC, q, D);
      const eatA = q > 1.2 && q < 5.4 ? Math.pow(Math.max(0, Math.sin((q - 1.2) * 1.5)), 2) : 0, eatB = q > 1.8 && q < 5 ? Math.pow(Math.max(0, Math.sin((q - 2.4) * 1.35)), 2) : 0; bite(oA, 13, eatA, 1); bite(oB, 0, eatB, -1); const sh = Math.sin(t * 15) * .012; if (q > 10.4 && q < 14.2) { oA[46] += sh; oA[29] += sh * 1.2; oB[46] -= sh * .8; oC[46] += Math.sin(t * 13) * .012; }
      if (q > 6.2 && q < 8.5) { const n = .004 * Math.sin(t * 38); oA[2] += n; oA[13] -= n; oB[41] += n * .5; }
      let kernT = -1;
      if (on) { over(oA, A.turn, F - .3, .7, 4.6, .6); over(oA, A.offer, F - 6.0, .6, 1.8, .6); over(oA, A.turn, F - 9, .7, 5, .6); over(oB, B.turn, F - .5, .7, 7.6, .6); over(oB, B.hello, F - 9.5, .5, 1.6, .6); over(oB, B.turn, F - 12, .6, 2.2, .6); over(oC, C1.turn, F - .4, .7, 2.2, .6); over(oC, C1.munch, F - 3.8, .5, 1.4, .5); over(oC, C1.turn, F - 6.3, .7, 7.8, .6); over(oA, A.clap, F - 15.1, .4, 1.5, .7); over(oB, B.hello, F - 15.1, .4, 1.5, .7); const w = over(oC, C1.clap, F - 15, .4, 2, .7); if (w) { const n = Math.abs(Math.sin(t * 13)) * .07 * w; oC[0] += n; oC[13] -= n; } }
      else {
        const me = T.age('me'), wa = T.age('wave'), pa = T.age('pop'); if (since < 5 && me > 9) { over(oA, A.offer, since - .3, .5, 1.7, .7); over(oB, B.hello, since - .7, .5, 1.3, .7); }
        if (wa < 5) { over(oA, waveA, wa, .38, .35, .6); over(oB, waveB, wa - .38, .38, .35, .6); over(oC, waveUp, wa - .76, .38, .35, .6); over(oC, waveUp, wa - 1.75, .38, .35, .6); over(oB, waveB, wa - 2.13, .38, .35, .6); over(oA, waveA, wa - 2.51, .38, .4, .6); }
        if (pa < 4) { over(oB, B.jump, pa + .1, .22, .5, .6); over(oA, A.laugh, pa - .5, .4, 1.4, .7); over(oB, B.laugh, pa - 1.2, .4, 1.0, .7); over(oC, C1.point, pa - .7, .4, 1.3, .7); }
        if (me < 5) { over(oA, A.toss, me, .40, .85, .25); over(oA, A.catch, me - 1.40, .35, 1.6, .7); kernT = (me - .45) / .85; over(oB, B.laugh, me - 1.5, .4, 1.0, .7); }
      }
      const hop = 1 / .42, jmp = x => { const u = clamp((q - x) * hop); return .09 * Math.sin(u * Math.PI); };
      seat.h = .47 + jmp(8.64); body(a, oA, t, { cam: s.cam, seat }); seat.h = .47 + .6 * jmp(8.56) + (T.age('pop') < .5 ? .05 * Math.sin(T.age('pop') * 6.28) : 0); body(b, oB, t + 1.7, { cam: s.cam, seat }); seat.h = .47 + jmp(8.68); body(c, oC, t + 3.4, { cam: s.cam, seat });
      kern.visible = kernT > 0 && kernT < 1; if (kern.visible) { V.set(lerp(-.14, 0, kernT), lerp(1.20, 1.17, kernT) + 2.1 * kernT * (1 - kernT), lerp(.36, .13, kernT)); a.g.localToWorld(V); g.worldToLocal(V); kern.position.copy(V); kern.rotation.set(t * 9, t * 7, 0); }
      const e = T.age('cart') < 2 ? T.age('cart') : T.age('pop') < 2 ? T.age('pop') : T.age('me') < 1.5 ? 9 : q - 8.7, src = T.age('cart') < 2 ? SRC.cart : null, big = src ? 1.25 : 1;
      for (let i = 0; i < 46; i++) { const o = src || (T.age('pop') < 2 ? SRC.b : i % 2 ? SRC.b : SRC.a), x = e - .10 * rnd(i, 2) * (src ? 4 : 1), vx = Math.sin(i * 12.9) * .75, vy = (2.2 + 1.3 * (Math.sin(i * 7.7) * .5 + .5)) * big, vz = .3 + .7 * Math.sin(i * 3.3), y = o[1] + vy * x - 4.6 * x * x, v = x > 0 && y > .02 && x < 2 ? 1 + .5 * rnd(i, 3) : 0; M.makeScale(v, v, v); M.setPosition(o[0] + vx * x, y, o[2] + vz * x); pop.setMatrixAt(i, M); } pop.instanceMatrix.needsUpdate = true;
      const v = ss(1.0, 1.5, q) * (1 - ss(6.2, 6.7, q)) * (1 - dim), k = [ss(2.0, 2.3, q), ss(3.0, 3.3, q), 0], id = k.map(n => n.toFixed(2)).join(); sh2.visible = v > .01 && !s.shot; sh2.position.set(W ? 1.45 : .52, (W ? 1.95 : 2.02) + .012 * Math.sin(t * 1.4), -4.3); sh2.scale.setScalar(Math.max(.001, v * (W ? .95 : .74))); if (id !== lk) { lk = id; sh2.redraw(k); }
      dust.tick(t);
    } };
  }
};
