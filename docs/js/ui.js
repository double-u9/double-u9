// The words around the picture: station card, next-stop call, line map, sound, and the plain list if 3D cannot run.
import { DATA } from './data.js';
import { audio } from './sound.js';
const $ = s => document.querySelector(s), body = document.body;
const card = $('#card'), next = $('#next'), map = $('#map'), hint = $('#hint'), load = $('#load');
/* the loading line: ten stops in their own colours, passed as the real files arrive */
const dots = []; { const svg = load.querySelector('svg'), q = svg.querySelector('.q'), L = q.getTotalLength(); Object.values(DATA).forEach((d, i) => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'), p = q.getPointAtLength(L * i / 9); c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 5.5); c.style.setProperty('--d', d.c); svg.append(c); dots.push(c); }); }
let far = 0;
const ext = u => u.startsWith('mailto') ? '' : ' target="_blank" rel="noopener"';
const links = d => d.links.map(([n, u], i) => `<a class="${i ? 'b' : 'b main'}" href="${u}"${ext(u)}>${n}</a>`).join('');
let api, ids = [], timer, told = 0, tt, knows = false; try { knows = !!localStorage.uu9tap; } catch { }
const list = () => { $('#stops').innerHTML = ids.map((id, i) => { const d = DATA[id]; return `<li style="--c:${d.c}"><button data-go="${id}"><i>${i}</i><span><b>${d.t}</b><small>${d.k}</small></span></button></li>`; }).join(''); };
export function plain() { // no WebGL: everything is still here, just as a page
  body.className = 'plain'; $('#flat').innerHTML = `<header><h1>Mohammed Firas</h1><p>AI engineer. ${DATA.home.d}</p><p class="r">${links(DATA.home)}</p></header>` + Object.entries(DATA).slice(1).map(([, d]) => `<section style="--c:${d.c}"><h2>${d.t}</h2><p class="k">${d.k}</p><p>${d.d}</p><p class="s">${d.s}</p><p class="r">${links(d)}</p></section>`).join('') + '<p class="s">Made with Claude Duet</p>'; load.remove();
}
const show = (id, k, n) => {
  const d = DATA[id]; body.style.setProperty('--c', d.c);
  if (card.dataset.id === id && card.classList.contains('on')) return; card.dataset.id = id; card.classList.remove('on');
  card.innerHTML = `<div id="tip" aria-hidden="true">Tap things</div><div class="top"><i>${ids.indexOf(id)}</i><h2><span>${d.t}</span></h2></div><p class="k">${d.k}</p><p class="d">${d.d}</p><p class="s">${d.s}</p>${d.links.length ? `<p class="r">${links(d)}</p>` : ''}`; void card.offsetWidth; card.classList.add('on'); $('#live').textContent = `Station ${ids.indexOf(id)}: ${d.t}. ${d.d}`;
};
export const ui = {
  progress(p) { if (p <= far) return; far = p; load.style.setProperty('--p', p); dots.forEach((c, i) => c.classList.toggle('y', p >= i / 9 - .001)); },
  leave(ride, st, S) { clearTimeout(timer); if (!ride) return; ui.tipOff(); card.classList.remove('on'); if (st >= 0) { const d = DATA[S[st].id]; next.innerHTML = `<small>Next stop</small><b>${d.t}</b>`; next.style.setProperty('--c', d.c); } else next.innerHTML = '<small>Going back to</small><b>The platform</b>'; next.classList.add('on'); body.classList.add('ride'); },
  arrive(i, st, S, stops) {  ui.hint(false); ids = S.map(s => s.id); body.classList.remove('ride'); next.classList.remove('on'); body.classList.toggle('door', st < 0); if (st >= 0) { show(S[st].id); try { history.replaceState(null, '', '#' + S[st].id); } catch { } } else { card.classList.remove('on'); ui.hint(true); }
    $('#up').disabled = i === 0; $('#down').disabled = i === stops.length - 1; $('#rail').style.setProperty('--p', i / (stops.length - 1)); if (!$('#stops').children.length) list(); document.querySelectorAll('#stops button').forEach((b, n) => b.toggleAttribute('aria-current', n === st)); },
  hint(on) { hint.classList.toggle('on', on); }, fade(v) { $('#gl').style.opacity = v; }, open: () => map.open,
  lost() { if (!sessionStorage.lost) { sessionStorage.lost = 1; location.reload(); } else plain(); },
  tapped(x, y, hit) { // a small ring where the finger landed
    const e = document.createElement('i'); e.className = hit ? 'rip hit' : 'rip'; e.style.left = x + 'px'; e.style.top = y + 'px'; body.append(e); setTimeout(() => e.remove(), 900); if (hit) { knows = true; try { localStorage.uu9tap = 1; } catch { } ui.tipOff(); }
  },
  tip() { if (knows || told) return; told = 1; setTimeout(() => { if (knows || body.classList.contains('ride')) { told = 0; return; } $('#tip')?.classList.add('on'); tt = setTimeout(ui.tipOff, 5200); }, 1600); },
  tipOff() { clearTimeout(tt); $('#tip')?.classList.remove('on'); },
  ready() { ui.progress(1); setTimeout(() => load.classList.add('gone'), 450); setTimeout(() => load.remove(), 2100); window.__ready = 1; }
};
export function wire(a) {
  api = a; $('#up').onclick = () => a.next(-1); $('#down').onclick = () => a.next(1); $('#open').onclick = () => map.showModal(); $('#shut').onclick = () => map.close();
  map.addEventListener('click', e => { if (e.target === map) map.close(); const b = e.target.closest('[data-go]'); if (b) { map.close(); a.go(a.stopOf(b.dataset.go)); } });
  const s = $('#snd'); s.onclick = () => { const on = audio.toggle(); s.setAttribute('aria-pressed', on); s.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); };
  addEventListener('hashchange', () => { const i = a.stopOf(location.hash.slice(1)); if (i > 0) a.go(i); });
}
