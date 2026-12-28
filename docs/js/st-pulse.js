import { THREE, room, cast, motes, glow, beam, sign, font, rr, lerp, ss, loop, clamp } from './core.js';
import { card, headset, put } from './props.js';
import { reach, hand, sit, alive, rot, hold, inHand, mx3 } from './rig.js';
const D = 14, CO = ['#ff5a7a', '#ffb23e', '#5dffb0', '#43c7ff', '#a884ff'];
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FN = 'uniform float t,m,A;uniform vec3 C[5];varying vec2 u;float n(float x){return sin(x*3.1)*.5+sin(x*7.3+1.)*.25+sin(x*13.7+2.)*.14;}float ln(float d,float w){return smoothstep(w,w*.25,abs(d));}';
export const pulse = {
  id: 'pulse', name: 'PULSE', short: 'PULSE',
  light: { sky: '#a9c0ff', ground: '#1a2a6a', hemi: 1.35, key: '#ffe9d2', kp: 2.5, kd: [-2.5, 5, 4], back: '#5a9dff', bp: 4, bd: [1, 3, -6], rim: '#7fd0ff', gloss: .9 },
  shots: [{ l: [0, 1.75, -.45, 0, 1.78, -5.2, 54], p: [0, 1.75, .3, -.10, 1.55, -5.0, 66] }, { l: [0.1, 1.62, -2.6, -1.95, 1.18, -4.8, 46], p: [-0.35, 1.6, -2.45, -1.45, 1.12, -4.75, 56] }],
  async build({ g, floorMat }) {
    const [r, C] = await Promise.all([room('pulse', floorMat), cast('c_pulse')]); g.add(r.g);
    const m = C.noor(), a = 38 * Math.PI / 180, T = (x, z) => [-1.26 + x * Math.cos(a) + z * Math.sin(a), -4.42 - x * Math.sin(a) + z * Math.cos(a)], c0 = T(0, -.62); g.add(m.g); put(m.g, c0[0], 0, c0[1], 0, a); m.b.head.add(put(headset('#1b2a5c'), 0, .095, -.01, 0, 0, 0, .98));
    const U = () => ({ t: { value: 0 }, m: { value: 0 }, A: { value: 2.57 }, C: { value: CO.map(c => new THREE.Color(c)) } });
    /* five model lines run in from the left and settle into one forecast with its band */
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.75), new THREE.ShaderMaterial({ uniforms: U(), vertexShader: VS, fragmentShader: FN + `void main(){vec2 p=u;vec3 c=mix(vec3(.018,.035,.10),vec3(.03,.07,.19),p.y);vec2 gr=abs(fract(p*vec2(18.,7.))-.5);c+=vec3(.05,.10,.26)*smoothstep(.47,.5,max(gr.x,gr.y));
      float now=.60,x=p.x*2.4+t*.16;float base=.42+.17*n(x*.8)+.10*p.x;float past=step(p.x,now);
      float f=clamp((p.x-now)/(1.-now),0.,1.);float target=.42+.17*n((now*2.4+t*.16)*.8)+.10*now+f*(.16+.05*sin(t*.4))+.02*sin(f*9.+t*.5);
      for(int i=0;i<5;i++){float k=float(i);float o=.07*n(x*1.6+k*4.1)+.055*(k-2.)*(.5+.5*sin(t*.3+k));float y=p.x<now?base+o*(1.-m*.35):target+(k-2.)*.13*f*(1.-m)+o*(1.-m)*.7;float w=p.x<now?.013:.010;c+=C[i]*(ln(p.y-y,w)*(p.x<now?1.:1.-m*.8)+.18*ln(p.y-y,w*4.));}
      if(p.x>now){float b=.03+.12*f;c+=vec3(.25,.6,1.)*.30*m*smoothstep(b,b-.012,abs(p.y-target));c=mix(c,vec3(.93,.98,1.),m*ln(p.y-target,.020));c+=vec3(.3,.6,1.)*m*.35*ln(p.y-target,.07);}
      c+=vec3(.5,.75,1.)*.6*ln(p.x-now,.0022)*step(.5,fract(p.y*16.));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` })); scr.position.set(0, 2.55, -7.10); g.add(scr);
    const cap = sign(4.5, .22, 220, (x, w, h) => { x.clearRect(0, 0, w, h); x.textBaseline = 'middle'; x.font = font(600, .13); x.fillStyle = '#b9ccff'; x.textAlign = 'left'; x.fillText('Five models', .12, h / 2); x.fillText('One forecast', 2.80, h / 2); }, { alpha: true }); g.add(put(cap, 0, 3.28, -7.07));
    /* the single line stands up out of the dais */
    const hol = new THREE.Mesh(new THREE.PlaneGeometry(1.25, .72), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: U(), vertexShader: VS, fragmentShader: FN + 'void main(){vec2 p=u;float x=p.x*2.2+t*.5;float y=.42+.16*n(x*.8)+.14*p.x;float e=smoothstep(0.,.12,p.x)*smoothstep(1.,.88,p.x);float b=.05+.16*p.x;vec3 c=vec3(0.);for(int i=0;i<5;i++){float k=float(i);c+=C[i]*ln(p.y-y-(k-2.)*.11*(1.-m)-.05*n(x*2.+k*3.)*(1.-m),.020)*(1.-m*.9);}c+=vec3(.25,.6,1.)*.4*m*smoothstep(b,b-.03,abs(p.y-y))+vec3(1.)*m*ln(p.y-y,.030);c+=vec3(.2,.5,1.)*.10*step(.86,fract(p.y*22.));gl_FragColor=vec4(c*e*1.15,1.);}' })); hol.position.set(0, .98, -4.15); g.add(hol);
    const bm = beam('#7fc8ff', .62, .36, 1.05, .42); bm.position.set(0, .74, -4.15); bm.userData.nomirror = true; g.add(bm);
    const name = sign(2.5, .66, 300, (x, w, h) => { x.fillStyle = '#080d1f'; x.fillRect(0, 0, w, h); x.fillStyle = '#43c7ff'; x.beginPath(); x.arc(.34, h / 2, .215, 0, 7); x.fill(); x.fillStyle = '#080d1f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(800, .31); x.fillText('7', .34, h / 2 + .018); x.textAlign = 'left'; x.fillStyle = '#eaf4ff'; x.font = font(800, .39); x.fillText('PULSE', .64, h / 2 + .012); CO.forEach((c, i) => { x.strokeStyle = c; x.lineWidth = .022; x.beginPath(); const y = .16 + i * .085; x.moveTo(1.84, y); x.bezierCurveTo(2.02, y, 1.98, h / 2, 2.2, h / 2); x.stroke(); }); x.strokeStyle = '#fff'; x.lineWidth = .04; x.beginPath(); x.moveTo(2.18, h / 2); x.lineTo(2.4, h / 2); x.stroke(); }); g.add(put(name, 0, 3.72, -5.325));
    const sp = CO.map((c, i) => { const o = glow(c, 1.0, .5), x = (i - 2) * 1.02; o.position.set(x, .8, -5.85 + Math.abs(i - 2) * .16 + .3); g.add(o); return o; }), dots = CO.map((c, i) => { const o = [0, 1, 2].map(() => { const s = glow(c, .34, 1); g.add(s); return s; }), x = (i - 2) * 1.02, z = -5.85 + Math.abs(i - 2) * .16; o.path = new THREE.CatmullRomCurve3([[x, .24, z + .3], [x, .14, z + .55], [x * .75, .11, -4.95], [x * .3, .11, -4.55], [0, .11, -4.3]].map(p => new THREE.Vector3(...p))); return o; });
    const lab = card(.98, .30, (x, w, h, k = 0) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#eaf6ff'; x.font = font(800, .115); x.fillText(k ? 'One forecast' : 'Mixing 5 models', w / 2, h / 2 + .006); }, 420, '#0b1740', '#43c7ff'); g.add(lab); let lk = -1;
    const dust = motes(70, [[-4, .3, -7], [4, 4.6, -1]], '#8fc4ff', .030, [.01, .06, 0], .55); g.add(dust); const V = new THREE.Vector3();
    return { tick(t, dt, s) {
      const q = loop(t + 1, D), mg = ss(4.2, 6.2, q) * (1 - ss(12.6, 13.8, q)), W = s.asp >= 1, joy = ss(6, 6.5, q) * (1 - ss(9, 9.8, q)), look = ss(3.2, 4, q) * (1 - ss(5.6, 6.1, q));
      for (const o of [scr, hol]) { o.material.uniforms.t.value = t; o.material.uniforms.m.value = mg; } hol.position.y = .98 + .02 * Math.sin(t * 1.3); bm.material.uniforms.o.value = .32 + .1 * Math.sin(t * 3);
      for (let i = 0; i < 5; i++) { const w = Math.sin(t * (3.0 + i * .22) + i * 1.3); r.nodes['p' + i].position.y = .86 + .13 * w; sp[i].position.y = .86 + .13 * w; sp[i].material.opacity = .42 + .16 * w; dots[i].forEach((d, k) => { const u = loop(t * .42 + k / 3 + i * .13, 1); dots[i].path.getPoint(u, V); d.position.copy(V); d.material.opacity = Math.sin(u * Math.PI); }); }
      { const c = m; alive(c, t); sit(c, .47, .12, .36); rot(c.b.spine, .10 - .16 * joy, -.12 * look, 0); rot(c.b.head, .16 - .2 * joy - .12 * look, lerp(.05, -.55, look) - .1 * joy, .05 * Math.sin(t * .8)); const ty = 1 - joy; for (const [S, k] of [['L', 1], ['R', -1]]) { const n = Math.sin(t * 13 + (k > 0 ? 0 : 1.7)) * .018 * ty; hold(c, S, mx3([k * .13, .815 + n, .49], [k * .33, 1.63 + .04 * Math.sin(t * 9), .16], joy), mx3([-k * .10, -.12, 1], [k * .10, 1, .05], joy), mx3([0, -1, -.1], [-k * .1, 0, 1], joy), [k, -.7, 0]); } c.b.mouth.scale.set(1 + .3 * joy, 1 + 2 * joy, 1); c.b.brow.position.y = c.rest.brow.y + .012 * joy; }
      const v = ss(1.2, 1.7, q) * (1 - ss(12, 12.5, q)), k = mg > .8 ? 1 : 0; lab.visible = v > .01 && !s.shot; lab.position.set(0, 1.50 + .012 * Math.sin(t * 1.5), -4.1); lab.scale.setScalar(Math.max(.001, v * (W ? .86 : .80))); if (k !== lk) { lk = k; lab.redraw(k); }
      dust.tick(t);
    } };
  }
};
