// Departure board: the next stops roll by.
(function () {
  var stops = ['Radiohead', 'VI', 'Checkmate', 'Legal Advisor', 'Nova', 'KINO', 'PULSE', 'Texture Retrieval'];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var a = document.getElementById('b1'), b = document.getElementById('b2'), i = 0;
  var rows = a.parentNode.parentNode.querySelectorAll('.row:not(.head) span:first-child');
  setInterval(function () {
    i = (i + 1) % stops.length;
    var j = (i + 1) % stops.length;
    a.textContent = stops[i]; b.textContent = stops[j];
    rows[0].textContent = '0' + (i + 1); rows[1].textContent = '0' + (j + 1);
  }, 2600);
})();
