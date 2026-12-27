(()=>{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

/* ---------- detector ---------- */
const hero=$('#top'),det=$('#det');
const targets=$$('#top [data-det]');
function mk(cls){const d=document.createElement('div');d.className='box '+cls;d.innerHTML='<b></b>';det.appendChild(d);return d}
const main=mk(''),alt1=mk('alt'),alt2=mk('alt');
function rel(el){const h=hero.getBoundingClientRect(),r=el.getBoundingClientRect();return{x:r.left-h.left,y:r.top-h.top,w:r.width,h:r.height}}
function conf(seed){return (0.9+((seed*7919)%97)/1000).toFixed(2)}
function put(box,el,c){const p=rel(el),pad=6,hw=hero.clientWidth;box.style.width=Math.min(p.w+pad*2,hw-Math.max(p.x-pad,2)-3)+'px';box.style.height=(p.h+pad*2)+'px';box.style.transform='translate('+Math.max(p.x-pad,2)+'px,'+(p.y-pad)+'px)';box.classList.toggle('low',p.y<70);box.querySelector('b').textContent=el.dataset.det+' '+(c||conf(el.dataset.det.length+p.w|0));box.el=el}
let i=0,last=0,user=0;
function step(){const n=targets.length;put(main,targets[i%n]);put(alt1,targets[(i+3)%n]);put(alt2,targets[(i+7)%n]);i++}
step();
if(!RM){setInterval(()=>{if(document.hidden||Date.now()-user<2600)return;const r=hero.getBoundingClientRect();if(r.bottom<0)return;step()},1500)}
function nearest(x,y){let best=null,bd=1e9;for(const t of targets){const r=t.getBoundingClientRect();const dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom),d=dx*dx+dy*dy;if(d<bd){bd=d;best=t}}return best}
function track(e){const p=e.touches?e.touches[0]:e;if(!p)return;user=Date.now();const t=nearest(p.clientX,p.clientY);if(t&&t!==main.el){main.classList.add('fast');put(main,t);$$('.objs a.hit').forEach(a=>a.classList.remove('hit'));if(t.closest('.objs'))t.classList.add('hit')}}
hero.addEventListener('pointermove',track,{passive:true});
hero.addEventListener('touchstart',track,{passive:true});
hero.addEventListener('touchmove',track,{passive:true});
addEventListener('resize',()=>{[main,alt1,alt2].forEach(b=>b.el&&put(b,b.el))});
document.fonts&&document.fonts.ready.then(()=>[main,alt1,alt2].forEach(b=>b.el&&put(b,b.el)));

/* ---------- VI sentences ---------- */
const S=[[['حوّل','k'],['٢٥ ألف','a'],['لعلي','p']],['intent: transfer','amount: 25,000 IQD','to: Ali'],
 [['ادفع','k'],['فاتورة الكهرباء','p'],['هسه','a']],['intent: pay bill','bill: electricity','when: now'],
 [['شكد','k'],['باقي','a'],['بحسابي','p']],['intent: balance','account: mine','answer: from the ledger']];
let vi=0;const say=$('#viSay'),read=$('#viRead');
$('#viNext').addEventListener('click',()=>{vi=(vi+2)%S.length;say.classList.add('out');setTimeout(()=>{say.innerHTML=S[vi].map(([t,c])=>'<span class="t '+c+'">'+t+'</span>').join(' ');read.innerHTML=S[vi+1].map(x=>'<span>'+x+'</span>').join('');requestAnimationFrame(()=>say.classList.remove('out'))},RM?0:300)});

/* ---------- law shelf ---------- */
const books=$$('#shelf button'),cite=$('#cite');
books.forEach(b=>{b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{books.forEach(x=>x.setAttribute('aria-pressed',x===b));cite.textContent='المصدر: '+b.dataset.c})});

/* ---------- film ---------- */
const T=['Salt Static','Paper Harbor','Kitebound','Northbound','Glass Orchard','Moonfern','Ember Street','Neon Psalms'];
const G=[['#ff6b3d','#3a0d12'],['#5ea8ff','#0a1530'],['#2fd1c5','#0b1f2e'],['#ffb547','#1b1a3a'],['#9b7bff','#140f2b'],['#7fd36a','#0f2216'],['#e5383b','#120c10'],['#ff8fb1','#2a0f22']];
const one=T.map((t,k)=>'<i style="background:radial-gradient(circle at '+(30+k*9%50)+'% '+(25+k*13%40)+'%,'+G[k][0]+' 0 22%,transparent 23%),linear-gradient(160deg,'+G[k][0]+'55,'+G[k][1]+' 60%)">'+t+'</i>').join('');
$('#film').innerHTML=one+one;

/* ---------- canvases ---------- */
const arts=[];
function art(cv,draw,onp){
  const o={cv,ctx:cv.getContext('2d'),draw,on:false,px:-1,py:-1,t:0};
  const size=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);cv.width=r.width*d;cv.height=r.height*d;o.w=r.width;o.h=r.height;o.ctx.setTransform(d,0,0,d,0,0);o.draw(o,0)};
  o.size=size;size();
  const mv=e=>{const r=cv.getBoundingClientRect(),p=e.touches?e.touches[0]:e;if(!p)return;o.px=p.clientX-r.left;o.py=p.clientY-r.top;onp&&onp(o,e.type);if(RM)o.draw(o,0)};
  cv.addEventListener('pointermove',mv,{passive:true});cv.addEventListener('pointerdown',mv,{passive:true});
  cv.addEventListener('touchmove',mv,{passive:true});
  cv.addEventListener('pointerleave',()=>{o.px=-1;if(RM)o.draw(o,0)});
  new IntersectionObserver(es=>{o.on=es[0].isIntersecting},{rootMargin:'80px'}).observe(cv);
  arts.push(o);return o;
}
addEventListener('resize',()=>arts.forEach(a=>a.size()));
if(!RM){const loop=ts=>{if(!document.hidden)for(const a of arts)if(a.on){a.t=ts/1000;a.draw(a,a.t)}requestAnimationFrame(loop)};requestAnimationFrame(loop)}

const R=s=>()=>(s=(s*16807)%2147483647)/2147483647;

/* Radiohead: bars */
art($('[data-art=bars]'),(o,t)=>{const c=o.ctx,W=o.w,H=o.h,n=40,bw=W/n;c.fillStyle='#000';c.fillRect(0,0,W,H);
  for(let k=0;k<n;k++){const x=k*bw+bw/2;let v=.18+.14*Math.sin(t*2.1+k*.45)+.1*Math.sin(t*3.7+k*1.3)+.08*Math.sin(t*.9+k*.2);
    if(o.px>=0){const d=Math.abs(x-o.px)/W;v+=Math.max(0,.75-d*3.2)*(1-o.py/H*.6)}
    v=Math.max(.04,Math.min(.95,v));const h=v*H*.8;
    c.fillStyle='rgba(236,236,236,'+(.35+v*.65)+')';c.fillRect(x-bw*.32,H/2-h/2,bw*.64,h)}
  c.fillStyle='#ececec';c.font='400 11px Mono,monospace';c.fillText('touch to play the bars',14,H-14)});

/* Checkmate: board */

const FEN=[...('rnbqkbnr'+'pppp.ppp'+'........'+'....p...'+'....P...'+'.....N..'+'PPPP.PPP'+'RNBQKB.R')];
const NAMES={r:'rook',n:'knight',b:'bishop',q:'queen',k:'king',p:'pawn'};
const GL={k:'\u265A',q:'\u265B',r:'\u265C',b:'\u265D',n:'\u265E',p:'\u265F'};
let cmSq=-1,cmAuto=0;
const cm=art($('[data-art=board]'),(o,t)=>{const c=o.ctx,W=o.w,H=o.h,m=Math.min(W,H)*.08,S=(Math.min(W,H)-m*2)/8,x0=(W-S*8)/2,y0=(H-S*8)/2;
  c.fillStyle='#e9dfcc';c.fillRect(0,0,W,H);
  if(!RM&&o.px<0&&t-cmAuto>1.3){cmAuto=t;let k;do{k=Math.random()*64|0}while(FEN[k]==='.'&&Math.random()<.7);cmSq=k}
  if(o.px>=0){const f=Math.floor((o.px-x0)/S),r=Math.floor((o.py-y0)/S);if(f>=0&&f<8&&r>=0&&r<8)cmSq=r*8+f}
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){c.fillStyle=(r+f)%2?'#b39b78':'#f3ecdf';c.fillRect(x0+f*S,y0+r*S,S,S);
    const p=FEN[r*8+f];if(p!=='.'){const w=p===p.toUpperCase();c.font=(S*.78)+'px "DejaVu Sans",serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=w?'#f7f1e6':'#15120e';c.strokeStyle=w?'#15120e':'transparent';c.lineWidth=1.2;c.fillText(GL[p.toLowerCase()],x0+f*S+S/2,y0+r*S+S*.55);if(w)c.strokeText(GL[p.toLowerCase()],x0+f*S+S/2,y0+r*S+S*.55)}}
  c.strokeStyle='#15120e';c.lineWidth=2;c.strokeRect(x0,y0,S*8,S*8);
  if(cmSq>=0){const f=cmSq%8,r=cmSq/8|0,p=FEN[cmSq],x=x0+f*S,y=y0+r*S;c.strokeStyle='#c8321f';c.lineWidth=2.5;c.strokeRect(x+2,y+2,S-4,S-4);
    const lab=p==='.'?'empty':(p===p.toUpperCase()?'white ':'black ')+NAMES[p.toLowerCase()];const txt=lab+' '+(.91+((cmSq*37)%8)/100).toFixed(2);
    c.font='400 11px Mono,monospace';c.textAlign='left';c.textBaseline='alphabetic';const tw=c.measureText(txt).width+10;let lx=Math.min(x,W-tw-4),ly=r===0?y+S+16:y-6;c.fillStyle='#c8321f';c.fillRect(lx,ly-13,tw,17);c.fillStyle='#fff';c.fillText(txt,lx+5,ly)}
  c.fillStyle='#6f6455';c.font='400 11px Mono,monospace';c.textAlign='left';c.fillText('touch a square: the model names it',x0,H-m*.35)});

/* Nova: sky */
const pts=[];{const r=R(7);const cl=[[.3,.35],[.7,.3],[.55,.7],[.2,.72],[.82,.7]];for(let k=0;k<170;k++){const q=cl[k%5],a=r()*6.28,d=Math.pow(r(),.6)*.17;pts.push([q[0]+Math.cos(a)*d,q[1]+Math.sin(a)*d*.9,k%5])}}
const NC=['#4b2bff','#ff5a36','#121212','#6a4dff','#ff8a6a'];
art($('[data-art=sky]'),(o,t)=>{const c=o.ctx,W=o.w,H=o.h;c.fillStyle='#fff';c.fillRect(0,0,W,H);
  let qx=o.px,qy=o.py;if(qx<0){qx=W*(.5+.3*Math.cos(t*.35));qy=H*(.5+.25*Math.sin(t*.5))}
  const P2=pts.map(p=>[p[0]*W+Math.sin(t*.6+p[0]*20)*2,p[1]*H+Math.cos(t*.5+p[1]*20)*2,p[2]]);
  const nn=P2.map((p,k)=>[(p[0]-qx)**2+(p[1]-qy)**2,k]).sort((a,b)=>a[0]-b[0]).slice(0,5);
  c.strokeStyle='rgba(75,43,255,.55)';c.lineWidth=1.2;for(const [,k] of nn){c.beginPath();c.moveTo(qx,qy);c.lineTo(P2[k][0],P2[k][1]);c.stroke()}
  for(const p of P2){c.fillStyle=NC[p[2]];c.globalAlpha=.75;c.beginPath();c.arc(p[0],p[1],2.4,0,6.29);c.fill()}c.globalAlpha=1;
  nn.forEach(([,k],j)=>{const p=P2[k];c.fillStyle='#4b2bff';c.beginPath();c.arc(p[0],p[1],5,0,6.29);c.fill();c.fillStyle='#121212';c.font='400 10px Mono,monospace';c.fillText(String(j+1),p[0]+7,p[1]-6)});
  c.fillStyle='#ff5a36';c.beginPath();c.arc(qx,qy,8,0,6.29);c.fill();c.strokeStyle='#ff5a36';c.beginPath();c.arc(qx,qy,14+Math.sin(t*3)*2,0,6.29);c.stroke();
  c.fillStyle='#5d5b56';c.font='400 11px Mono,monospace';c.fillText('your query, and its 5 nearest',14,H-14)});

/* PULSE: scope */
const series=[];{const r=R(3);let v=.5;for(let k=0;k<600;k++){v+=(r()-.5)*.05+(.5-v)*.02;series.push(v)}}
art($('[data-art=scope]'),(o,t)=>{const c=o.ctx,W=o.w,H=o.h,n=120,off=Math.floor((RM?0:t*12))%(series.length-n-30);
  c.fillStyle='#191b18';c.fillRect(0,0,W,H);c.strokeStyle='#2d312b';c.lineWidth=1;
  for(let k=1;k<8;k++){c.beginPath();c.moveTo(k*W/8,0);c.lineTo(k*W/8,H);c.stroke()}for(let k=1;k<6;k++){c.beginPath();c.moveTo(0,k*H/6);c.lineTo(W,k*H/6);c.stroke()}
  const X=i=>i/(n+30)*W,Y=v=>H*.9-v*H*.8;
  c.strokeStyle='#ffb347';c.lineWidth=2;c.shadowColor='#ffb347';c.shadowBlur=8;c.beginPath();for(let i=0;i<n;i++){const v=series[off+i];i?c.lineTo(X(i),Y(v)):c.moveTo(X(i),Y(v))}c.stroke();c.shadowBlur=0;
  const lv=series[off+n-1];c.fillStyle='rgba(155,227,138,.16)';c.beginPath();c.moveTo(X(n-1),Y(lv));for(let i=0;i<=30;i++)c.lineTo(X(n-1+i),Y(lv+.002*i)-i*1.2);for(let i=30;i>=0;i--)c.lineTo(X(n-1+i),Y(lv+.002*i)+i*1.2);c.fill();
  c.strokeStyle='#9be38a';c.setLineDash([4,4]);c.beginPath();c.moveTo(X(n-1),Y(lv));c.lineTo(X(n+29),Y(lv+.06));c.stroke();c.setLineDash([]);
  if(o.px>=0&&o.px<X(n-1)){const i=Math.round(o.px/W*(n+30)),v=series[off+i];c.strokeStyle='#e8e3d4';c.beginPath();c.moveTo(X(i),0);c.lineTo(X(i),H);c.stroke();c.fillStyle='#ffb347';c.beginPath();c.arc(X(i),Y(v),5,0,6.29);c.fill();c.fillStyle='#e8e3d4';c.font='400 11px Mono,monospace';c.fillText('t-'+(n-1-i),Math.min(X(i)+8,W-50),18)}
  c.fillStyle='#9be38a';c.font='400 11px Mono,monospace';c.fillText('forecast band',Math.min(X(n-1)+4,W-100),Y(lv)-40)});

/* Texture: tiles + real color-histogram ranking */
const tiles=[];{const r=R(11);for(let k=0;k<12;k++){const pink=.35+r()*.6,dens=.3+r()*.7;tiles.push({pink,dens,seed:(r()*1e6|0)+1})}}
function hist(t){return[t.pink,1-t.pink,t.dens,1-t.dens]}
let pick=-1,rank=[];
function choose(k){pick=k;const h=hist(tiles[k]);rank=tiles.map((t,j)=>[j===k?1e9:hist(t).reduce((s,v,i)=>s+(v-h[i])**2/(v+h[i]+1e-6),0),j]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(x=>x[1]);$('#txNote').textContent='Its 3 closest by color, ranked with χ² distance'}
const tx=art($('[data-art=tissue]'),(o,t)=>{const c=o.ctx,W=o.w,H=o.h,cols=W>H*1.2?4:3,rows=Math.ceil(12/cols),g=8,s=Math.min((W-g*(cols+1))/cols,(H-g*(rows+1)-30)/rows),x0=(W-(s*cols+g*(cols-1)))/2;
  o.grid={cols,s,g,x0};c.fillStyle='#fbf6ef';c.fillRect(0,0,W,H);
  tiles.forEach((tl,k)=>{const x=x0+(k%cols)*(s+g),y=g+Math.floor(k/cols)*(s+g),r=R(tl.seed);
    c.save();c.beginPath();c.rect(x,y,s,s);c.clip();c.fillStyle='rgb('+(240-tl.pink*30|0)+','+(200-tl.pink*90|0)+','+(220-tl.pink*50|0)+')';c.fillRect(x,y,s,s);
    const nb=14+tl.dens*40|0;for(let i=0;i<nb;i++){c.fillStyle='rgba('+(75+r()*30|0)+','+(58+r()*20|0)+',140,'+(.5+r()*.4)+')';c.beginPath();c.ellipse(x+r()*s,y+r()*s,2+r()*s*.06,1.5+r()*s*.045,r()*3,0,6.29);c.fill()}
    c.restore();
    if(k===pick){c.strokeStyle='#2a2140';c.lineWidth=3;c.strokeRect(x+1.5,y+1.5,s-3,s-3)}
    const ri=rank.indexOf(k);if(pick>=0&&ri>=0){c.strokeStyle='#d9668f';c.lineWidth=3;c.strokeRect(x+1.5,y+1.5,s-3,s-3);c.fillStyle='#d9668f';c.fillRect(x,y,22,22);c.fillStyle='#fff';c.font='700 13px M,sans-serif';c.fillText(String(ri+1),x+7,y+16)}
  })},(o,type)=>{if(type!=='pointerdown')return;const {cols,s,g,x0}=o.grid,col=Math.floor((o.px-x0)/(s+g)),row=Math.floor((o.py-g)/(s+g)),k=row*cols+col;if(col>=0&&col<cols&&k>=0&&k<12){choose(k);o.draw(o,0)}});
choose(4);tx.draw(tx,0);
})();
