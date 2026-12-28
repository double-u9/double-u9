import { THREE, room, cast, motes, beam, sign, font, rr, lerp, ss, loop, clamp, ease } from './core.js';
import { card, put } from './props.js';
import { reach, hand, sit, alive, rot } from './rig.js';
const D = 13;
export const ck = {
  id: 'checkmate', name: 'Checkmate', short: 'Checkmate',
  light: { sky: '#ffffff', ground: '#7a2a26', hemi: 1.5, key: '#fff3e0', kp: 2.6, kd: [-2.5, 5, 4], back: '#ff5a48', bp: 2.4, bd: [.5, 3, -6], rim: '#ffd9d0', gloss: .9 },
  shots: [{ l: [0, 1.72, -.45, 0, 1.80, -5.2, 54], p: [0, 1.75, .3, 0, 1.55, -5.0, 66] }],
  async build({ g, floorMat }) {
    const [r, C] = await Promise.all([room('ck', floorMat), cast('c_ck')]); g.add(r.g);
    const a = C.eve(), b = C.max(); g.add(a.g, b.g); put(a.g, -.98, 0, -4.78, 0, 1.12); put(b.g, .98, 0, -4.78, 0, -1.12);
    const kn = r.nodes.kn, k0 = kn.position.clone();
    /* camera cone and the grid it reads the board with */
    const cone = beam('#ff6a55', .05, .52, 1.72, .30); cone.position.set(0, 2.47, -4.7); cone.userData.nomirror = true; g.add(cone);
    const grid = new THREE.Mesh(new THREE.PlaneGeometry(.80, .80).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 }, m: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float t,k,m;varying vec2 u;void main(){vec2 q=u*8.,f=abs(fract(q)-.5);float l=smoothstep(.43,.5,max(f.x,f.y));float s=smoothstep(.10,.0,abs(u.y-t));float seen=step(t,u.y);vec3 c=vec3(1.,.35,.28)*(l*.8*seen+s*1.6)*k;vec2 A=floor(q);float hit=(A==vec2(5.,2.)||A==vec2(6.,0.))?1.:0.;float path=(A==vec2(6.,1.)||A==vec2(6.,2.))?.45:0.;c+=vec3(.25,1.,.6)*(hit+path)*m*(.6+.4*smoothstep(.2,.5,max(f.x,f.y)));gl_FragColor=vec4(c,1.);}' })); grid.position.set(0, .905, -4.7); g.add(grid);
    const name = sign(2.6, .72, 300, (x, w, h) => { x.fillStyle = '#0d0e12'; x.fillRect(0, 0, w, h); x.fillStyle = '#e1251f'; x.beginPath(); x.arc(.34, h / 2, .215, 0, 7); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(800, .31); x.fillText('3', .34, h / 2 + .018); x.textAlign = 'left'; x.fillStyle = '#fbf6ea'; x.font = font(800, .37); x.fillText('Checkmate', .66, h / 2 + .01); }); g.add(put(name, 0, 3.70, -5.53));
    const see = card(1.16, .46, (x, w, h, u = 0, v = 0) => { x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#ff8a7a'; x.font = font(600, .066); x.fillText(u < 1 ? 'Reading the board' : 'Best move', .08, .10); x.fillStyle = '#fff'; x.font = font(800, .15); if (u < 1) { x.fillText(Math.round(u * 18) + ' pieces', .08, .225); } else x.fillText('Nf3', .08, .225); rr(x, .08, .345, w - .16, .042, .021); x.fillStyle = '#3a3c46'; x.fill(); rr(x, .08, .345, Math.max(.042, (w - .16) * (u < 1 ? u : lerp(.5, .78, v))), .042, .021); x.fillStyle = u < 1 ? '#ff5a48' : '#fbf6ea'; x.fill(); if (u >= 1) { x.textAlign = 'right'; x.fillStyle = '#5dffb0'; x.font = font(800, .10); x.fillText('+1.8', w - .08, .22); } }, 420, '#121319', '#ff5a48'); g.add(see);
    const dust = motes(50, [[-4, .3, -7], [4, 5, -1]], '#fff0dc', .028, [.02, .04, 0], .4); g.add(dust); let last = -1;
    return { tick(t, dt, s) {
      const q = loop(t + 1.5, D), scan = clamp((q - .8) / 2.6), done = ss(3.6, 4.0, q), mv = clamp((q - 5.6) / 1.5), back = clamp((q - 11.4) / 1.1), out = 1 - ss(11.0, 11.5, q);
      grid.material.uniforms.t.value = 1 - scan; grid.material.uniforms.k.value = ss(.5, .8, q) * (1 - ss(3.6, 4.4, q) * .85) * out; grid.material.uniforms.m.value = done * out * (.75 + .25 * Math.sin(t * 5)); cone.material.uniforms.o.value = (.14 + .24 * (1 - done)) * out;
      // the giant knight plays the move: up, two forward, one across, down
      const u = back > 0 ? 1 - ease(back) : ease(mv), up = Math.sin(clamp(u) * Math.PI); kn.position.set(k0.x + .95 * ss(.55, 1, u) - .0, k0.y + up * .75, k0.z + 1.05 * ss(0, .6, u)); kn.rotation.set(-.10 * up, .25 * u, 0);
      const thud = mv >= 1 && !back ? Math.exp(-(q - 7.1) * 6) * Math.sin((q - 7.1) * 40) * .012 : 0; kn.position.y += Math.max(0, thud);
      { const c = a, th = 1 - ss(5.0, 5.5, q) + ss(8, 9, q); alive(c, t); sit(c, .47, .12, .36); rot(c.b.spine, .16, -.10, 0); const hd = clamp(th); reach(c, 'R', lerp(-.02, .02, hd), lerp(.90, 1.27, hd), lerp(.46, .215, hd), -.7, -1, 0); hand(c, 'R', lerp(-1.2, -2.4, hd), 0, lerp(0, .5, hd)); reach(c, 'L', .15, .80, .30, 1, -.5, 0); hand(c, 'L', -1.3, 0, -.8); rot(c.b.head, .20 - .12 * ss(6.2, 7, q) * (1 - ss(9, 10, q)), .06 * Math.sin(t * .6) + .1, .06 * Math.sin(t * .4)); const w = ss(7.0, 7.5, q) * (1 - ss(10, 11, q)); c.b.brow.position.y = c.rest.brow.y + .010 * w; c.b.mouth.scale.set(1 + .15 * w, 1 + .8 * w, 1); }
      { const c = b, w = ss(7.0, 7.4, q) * (1 - ss(10.4, 11.2, q)); alive(c, t); sit(c, .47, .13, .36); rot(c.b.spine, .13 - .18 * w, .08, 0); reach(c, 'R', lerp(-.12, -.17, w), lerp(.79, 1.46, w), lerp(.40, .11, w), -1, -.6, 0); hand(c, 'R', lerp(-1.3, -2.6, w), 0, lerp(.6, .3, w)); reach(c, 'L', lerp(.12, .17, w), lerp(.79, 1.46, w), lerp(.40, .11, w), 1, -.6, 0); hand(c, 'L', lerp(-1.3, -2.6, w), 0, lerp(-.6, -.3, w)); rot(c.b.head, .20 - .30 * w, -.12 + .5 * w, .05 * Math.sin(t * .5)); c.b.mouth.scale.set(1 - .3 * w, 1 + 2.4 * w, 1); c.b.brow.position.y = c.rest.brow.y + .016 * w; }
      const p = ss(.6, 1, q) * out; see.visible = p > .01; const wide = s.asp >= 1; see.position.set(wide ? 1.02 : .0, (wide ? 2.02 : 2.02) + .012 * Math.sin(t * 1.5), -4.35); see.scale.setScalar(Math.max(.001, p * (wide ? .92 : .86))); const f = Math.floor(t * 18); if (f !== last && see.visible) { last = f; see.redraw(scan, ss(5.6, 8, q)); }
      dust.tick(t);
    } };
  }
};
