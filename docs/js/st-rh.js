import { THREE, room, cast, motes, beam, sign, font, rr, lerp, ss, loop, clamp } from './core.js';
import { guitar, mic, sticks, put } from './props.js';
import { reach, hand, sit, stand, alive, rot } from './rig.js';
const BPM = 92 / 60;
const NEWS = ['Now arriving: every album, in order', 'Please mind the reverb', 'The bear is not lost. He is early.', 'Quiet carriage closed. Sorry.', 'Last train leaves when the song ends'];
export const rh = {
  id: 'radiohead', name: 'Radiohead', short: 'Radiohead',
  light: { sky: '#8fb0ff', ground: '#c23a22', hemi: 1.25, key: '#ffd0b0', kp: 2.6, kd: [-1.5, 5, 4], back: '#ff4a28', bp: 4.2, bd: [.5, 3.5, -6], rim: '#ff7a55', gloss: .75, gt: '#cfe0ff' },
  shots: [{ l: [-1.3, 1.55, -.55, -.35, 1.85, -5.2, 58], p: [0, 1.55, .25, 0, 1.72, -5.2, 66] }, { l: [-2.55, 1.02, -.75, -1.05, .98, -3.9, 49], p: [-1.95, 1.05, -.35, -1.28, 1.10, -3.6, 58] }],
  async build({ g, floorMat }) {
    const [r, C] = await Promise.all([room('rh', floorMat), cast('c_rh')]); g.add(r.g);
    const T = {}; for (const k in C) { T[k] = C[k](); g.add(T[k].g); }
    const { singer, gtr, bass, drum, bear } = T;
    put(singer.g, 0, .44, -4.98); put(gtr.g, -1.16, .44, -5.02, 0, .22); put(bass.g, 1.16, .44, -5.10, 0, -.22); put(drum.g, 0, .96, -6.65); put(bear.g, -1.5, .06, -2.86, 0, .12);
    const ax = guitar('#d9402a'), bx = guitar('#3fa39a', true); for (const [c, a] of [[gtr, ax], [bass, bx]]) { c.b.chest.add(a); put(a, -.085, -.17, .155, 0, -.16, .38); }
    const m = mic(); g.add(m); put(m, .02, 1.79, -4.70, .5);
    const s1 = sticks(), s2 = sticks(); drum.b.Lha.add(put(s1, .02, -.03, .02, 1.3, 0, 0)); drum.b.Rha.add(put(s2, -.02, -.03, .02, 1.3, 0, 0));
    /* every television is one mesh and one shader */
    const tv = r.meta.tv, P = [], U = [], I = [], D = []; tv.forEach(([x, y, z, w, h, a], i) => { a *= Math.PI / 180; const c = Math.cos(a), s = Math.sin(a), o = P.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const dx = (u - .5) * w; P.push(x + dx * c, y + (v - .5) * h, z - dx * s); U.push(u, v); I.push(i); } D.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); tg.setAttribute('k', new THREE.Float32BufferAttribute(I, 1)); tg.setIndex(D);
    const TM = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, b: { value: 0 } }, vertexShader: 'attribute float k;varying vec2 u;varying float i;void main(){u=uv;i=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t,b;varying vec2 u;varying float i;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      void main(){vec2 p=u*2.-1.;p*=1.+dot(p,p)*.06;float ch=floor(mod(i*2.7+floor(t*.16+i*.37),5.));vec3 c;float n=h(floor(u*vec2(90.,64.))+floor(t*18.));
      if(ch<1.){float a=atan(p.y,p.x),r=length(p*vec2(1.,.8));float y=0.;for(int k=0;k<3;k++){float f=float(k);float R=.30+f*.20+.05*sin(a*(5.+f*2.)+t*(1.5+f)+i)*(.5+b);y+=smoothstep(.035,.0,abs(r-R))*(1.-f*.22);}c=mix(vec3(.02,.05,.09),vec3(.55,.95,.88),min(y,1.));}
      else if(ch<2.){float d=length(p*vec2(1.,.8));float r=smoothstep(.05,.0,abs(fract(d*2.2-t*.35)-.5)-.18);c=mix(vec3(.75,.12,.06),vec3(1.,.82,.55),r)*(1.-d*.35);}
      else if(ch<3.){c=vec3(n*.75)*vec3(.75,.9,1.2);}
      else if(ch<4.){float e=smoothstep(.02,.0,abs(p.y)-.42*(1.-p.x*p.x))*1.;float q=length(p-vec2(sin(t*.7+i)*.28,0.));c=mix(vec3(.05,.10,.20),vec3(.93,.95,1.),e);c=mix(c,vec3(.85,.20,.10),e*smoothstep(.33,.30,q));c=mix(c,vec3(.02),e*smoothstep(.15,.12,q));float bl=step(.93,fract(t*.21+i*.3));c=mix(c,vec3(.05,.10,.20),bl);}
      else {float x=floor((p.x+1.)*7.);float a=.25+.75*abs(sin(x*1.7+t*4.+i))*(.45+b*.7);float s=step(.12,fract((p.x+1.)*7.))*step((p.y+1.)*.5,a)*step(.25,fract(p.y*9.));c=mix(vec3(.03,.05,.10),mix(vec3(.2,.75,.95),vec3(1.,.35,.2),u.y),s);}
      c*=.82+.18*sin(u.y*260.);c+=n*.05;c*=smoothstep(1.25,.75,max(abs(p.x),abs(p.y)));c+=vec3(.10,.13,.18)*smoothstep(.6,.0,length(p-vec2(-.5,.6)));gl_FragColor=vec4(c,1.);}` });
    g.add(new THREE.Mesh(tg, TM));
    /* boards */
    const name = sign(2.6, .62, 300, (x, w, h) => { x.fillStyle = '#0b0d15'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8391f'; x.beginPath(); x.arc(.32, h / 2, .205, 0, 7); x.fill(); x.fillStyle = '#fff3e4'; x.font = font(800, .34); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('1', .32, h / 2 + .02); x.textAlign = 'left'; x.font = font(800, .37); x.fillText('Radiohead', .62, h / 2 - .04); x.font = font(600, .105); x.fillStyle = '#9fb4dd'; x.fillText('A fan-made stop on Line U9', .63, h / 2 + .21); });
    g.add(put(name, 0, 3.63, -4.93));
    let news = -1; const led = sign(2.6, .28, 260, (x, w, h, s = '', u = 0) => { x.fillStyle = '#0a0a0e'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff6a3c'; x.font = font(800, .135); x.textBaseline = 'middle'; x.textAlign = 'left'; const L = x.measureText(s).width; x.fillText(s, w - u * (L + w), h / 2 + .01); x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 24; i++) x.fillRect(0, i * h / 24, w, .004); });
    g.add(put(led, 0, 3.165, -4.93));
    const board = sign(1.78, 1.03, 300, (x, w, h) => { x.fillStyle = '#e9e4d6'; x.fillRect(0, 0, w, h); x.fillStyle = '#c4281c'; x.fillRect(0, 0, w, .16); x.fillStyle = '#fff'; x.font = font(800, .10); x.textBaseline = 'middle'; x.fillText('Tonight on this platform', .08, .085); x.fillStyle = '#1b2036'; x.font = font(800, .115); ['Every album', 'Live visualizer', 'Synced words', 'Android player'].forEach((s, i) => { x.fillStyle = '#c4281c'; x.beginPath(); x.arc(.12, .30 + i * .175, .032, 0, 7); x.fill(); x.fillStyle = '#1b2036'; x.fillText(s, .22, .305 + i * .175); }); });
    g.add(put(board, 3.9 - .53 * .058, 1.925, -2.5 + .85 * .058, 0, -.558));
    /* light and weather */
    const B = [beam('#ff8a5a', .06, .95, 4.4, .30), beam('#8fb8ff', .06, .85, 4.4, .24), beam('#ffd3a6', .06, .8, 4.4, .20)]; B[0].position.set(-1.7, 5.1, -4.4); B[1].position.set(1.7, 5.1, -4.4); B[2].position.set(0, 5.2, -4.6); B.forEach(b => { b.userData.nomirror = true; g.add(b); });
    const snow = motes(170, [[-5, 0, -7.6], [5, 5.2, -.6]], '#dfeaff', .030, [.10, -.34, .05], .8); g.add(snow);
    sit(bear, .36);
    return { tick(t, dt, s) {
      const b = t * BPM, k = Math.pow(Math.abs(Math.cos(b * Math.PI)), 6), h = Math.pow(Math.abs(Math.cos(b * Math.PI / 2)), 4); TM.uniforms.t.value = t; TM.uniforms.b.value = k;
      const sw = Math.sin(b * Math.PI / 2), sl = Math.sin(b * Math.PI / 4);
      // singer: leaning into the microphone, one hand on it
      { const c = singer; alive(c, t); stand(c, .13, .06, -.08, .012 * k); c.b.hips.position.x = sw * .035; rot(c.b.hips, 0, sl * .10, -sw * .03); rot(c.b.spine, .05, 0, sw * .05); c.b.chest.rotation.x += .05 + .03 * k; rot(c.b.neck, .02, 0, -sw * .04); rot(c.b.head, -.02 - .10 * ss(.2, .9, sl), sw * .10, sl * .16);
        const v = clamp(.55 + .45 * Math.sin(b * Math.PI * 2 + sl * 2) + .25 * Math.sin(t * 9)); c.b.mouth.scale.set(1 - .25 * v, 1 + v * 2.6, 1 + v * .25); c.b.mouth.position.y = c.rest.mouth.y - .010 * v; c.b.eyes.scale.y = sl > -.1 ? .10 : Math.max(.1, c.b.eyes.scale.y); c.b.brow.position.y = c.rest.brow.y + .007 * v;
        reach(c, 'R', .015, 1.215 + .01 * sw, .30, -1, -.7, .1); hand(c, 'R', -1.2, 0, .5); const u = ss(-.2, .8, sl); reach(c, 'L', lerp(.10, .60, u), lerp(1.14, 1.50, u) + .03 * k, lerp(.30, .22, u), 1, -.6, -.1); hand(c, 'L', -.4, 0, lerp(.6, 1.6, u)); }
      for (const [c, q, a] of [[gtr, 0, .92], [bass, 1.3, 1.0]]) { const n = Math.sin(b * Math.PI + q); alive(c, t); stand(c, .15, .05, -.05, .02 * k); rot(c.b.hips, 0, .06 * Math.sin(b * .8 + q), .02 * n); rot(c.b.spine, .06 + .03 * k, 0, 0); rot(c.b.head, .16 + .12 * k, q ? .15 : .30 + .15 * sl, .05 * n);
        reach(c, 'L', .37 * a, 1.09, .205, .9, -1, -.1); hand(c, 'L', -.7, 0, 2.2); const p = q ? Math.sin(b * Math.PI * 2) : Math.sin(b * Math.PI * 4); reach(c, 'R', -.085, .955 + .045 * p, .235, -1, .1, -.4); hand(c, 'R', -.5, .5, -.9); }
      { const c = drum; alive(c, t); sit(c, .44, .20, .30); rot(c.b.spine, .08); rot(c.b.head, .06 + .10 * k, .22 * Math.sin(b * .5), .06 * sw); c.b.mouth.scale.x = 1.1; const e = Math.pow(Math.max(0, Math.sin(b * Math.PI * 2)), .6), f = Math.pow(Math.max(0, Math.sin(b * Math.PI)), .7); reach(c, 'R', -.40, .98 + .16 * e, .36, -1, -.3, -.2); hand(c, 'R', -.7 + .7 * e, 0, 0); reach(c, 'L', .24, .92 + .30 * f, .36, 1, -.3, -.2); hand(c, 'L', -.6 + .9 * f, 0, 0); }
      { const c = bear, n = Math.sin(b * Math.PI); alive(c, t, 1.4); c.b.hips.position.set(0, .50, 0); rot(c.b.Lth, -1.42, .22, 0); rot(c.b.Rth, -1.42, -.22, 0); rot(c.b.Lkn, .55 + .10 * k, 0, 0); rot(c.b.Rkn, .55, 0, 0); rot(c.b.Lft, .7 - .35 * k); rot(c.b.Rft, .7); rot(c.b.spine, -.06, 0, sw * .05); rot(c.b.head, .02 + .11 * k, .28 * Math.sin(t * .23), -sw * .10); rot(c.b.Lsh, -.35, 0, -.42); rot(c.b.Lel, -.55, 0, -.25); rot(c.b.Rsh, -.35 + .12 * k, 0, .42); rot(c.b.Rel, -.55, 0, .25); c.b.eyes.scale.y *= .8; }
      B[0].rotation.set(.16, 0, .34 + .10 * Math.sin(t * .5)); B[1].rotation.set(.16, 0, -.34 + .10 * Math.sin(t * .43 + 1)); B[2].rotation.set(.05, 0, .03 * Math.sin(t * .6)); B[0].material.uniforms.o.value = .24 + .16 * h; B[1].material.uniforms.o.value = .20 + .12 * k;
      snow.tick(t); const q = Math.floor(t / 9) % NEWS.length, f = loop(t, 9) / 9; if (Math.floor(t * 24) !== news) { news = Math.floor(t * 24); led.redraw(NEWS[q], f); }
    } };
  }
};
