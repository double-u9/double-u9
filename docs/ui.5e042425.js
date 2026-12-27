// Which stop you're at, the side rail, and the arrival signal for the 3D scene and the sound.
(function () {
  var secs = [].slice.call(document.querySelectorAll('[data-pose]'));
  var rail = [].slice.call(document.querySelectorAll('.rail a'));
  var now = document.querySelector('.now'), txt = document.getElementById('nowTxt');
  var NAMES = ['Radiohead', 'VI', 'Checkmate', 'Legal Advisor', 'Nova', 'KINO', 'PULSE', 'Texture Retrieval', 'Smart Traffic Signal'];
  var COLS = ['#ef5b43', '#6fe3b4', '#f7ecd4', '#e9c46a', '#9b8cff', '#ff9a3c', '#3ddc97', '#ec8ac0', '#f2b33d'];
  var cur = -2, lastStop = -1, raf = 0;
  function label(el) {
    var st = el.getAttribute('data-stop');
    if (st !== null) { var i = +st; return [i, (i === 8 ? 'Soon · 09 ' : 'Stop ' + ('0' + (i + 1)).slice(-2) + ' · ') + NAMES[i], COLS[i]]; }
    var p = el.getAttribute('data-pose');
    if (p === 'hero') return [-1, 'Now boarding · Line U9', '#f2b33d'];
    if (p === 'about') return [-1, 'Next stop · Radiohead', '#f2b33d'];
    if (el.id === 'workshop') return [-1, 'End of the line', '#f2b33d'];
    return [-1, 'Last stop · Say hello', '#f2b33d'];
  }
  function check() {
    raf = 0;
    var mid = innerHeight * 0.5, best = 0;
    for (var j = 0; j < secs.length; j++) { var r = secs[j].getBoundingClientRect(); if (r.top <= mid) best = j; }
    if (best === cur) return; cur = best;
    var l = label(secs[best]);
    txt.textContent = l[1]; now.style.setProperty('--c', l[2]);
    rail.forEach(function (a, i) { a.classList.toggle('on', i === l[0]); });
    if (l[0] >= 0 && l[0] !== lastStop) dispatchEvent(new CustomEvent('u9:stop', { detail: { index: l[0] } }));
    lastStop = l[0];
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(check); }, { passive: true });
  addEventListener('resize', check); addEventListener('hashchange', check); addEventListener('load', check);
  check();
})();
