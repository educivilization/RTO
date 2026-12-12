/* Exam countdown and the hero OMR sheet. The page works even if this file fails. */
(function () {
  try {
    document.documentElement.classList.add('js');

    // Exam countdown (14 Jan 2027, 9:00 AM IST)
    var target = new Date('2027-01-14T09:00:00+05:30').getTime();
    var ids = ['cd-d', 'cd-h', 'cd-m', 'cd-s'], last = {};
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function tick() {
      var diff = target - Date.now(), box = document.getElementById('exam-countdown');
      if (!box) return;
      if (diff <= 0) { box.innerHTML = '<p class="cd-label" style="max-width:none">CET परीक्षा शुरू हो चुकी है — सभी को शुभकामनाएं!</p>'; return; }
      var v = [Math.floor(diff / 864e5), Math.floor(diff % 864e5 / 36e5), Math.floor(diff % 36e5 / 6e4), Math.floor(diff % 6e4 / 1e3)];
      ids.forEach(function (id, k) {
        var el = document.getElementById(id), s = k === 0 ? String(v[k]) : pad(v[k]);
        if (el && last[id] !== s) { el.textContent = s; if (last[id] !== undefined) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); } last[id] = s; }
      });
    }
    tick(); setInterval(tick, 1000);

    // Hero OMR sheet: teaches the 5th-option rule. Blank = -0.67, option E = 0.
    var rowsEl = document.getElementById('omr-rows');
    if (rowsEl) {
      var KEYS = ['A', 'B', 'C', 'D', 'E'];
      var picks = [1, 3, 4, null, null]; // B, D, E, blank, blank
      var PENALTY = 0.67;
      function render() {
        rowsEl.innerHTML = picks.map(function (p, i) {
          var st = p === null ? ['खाली · −0.67', 'neg'] : p === 4 ? ['E · 0 अंक', 'zero'] : ['उत्तर दिया', ''];
          return '<div class="omr-row"><span class="omr-n">' + (i + 1) + '</span><div class="omr-opts">' +
            KEYS.map(function (k, j) {
              return '<button type="button" class="bub' + (j === 4 ? ' bub-e' : '') + '" data-r="' + i + '" data-o="' + j +
                '" aria-pressed="' + (p === j) + '" aria-label="प्रश्न ' + (i + 1) + ', विकल्प ' + k + '">' + k + '</button>';
            }).join('') + '<span class="omr-st ' + st[1] + '">' + st[0] + '</span></div></div>';
        }).join('');
        var blanks = picks.filter(function (p) { return p === null; }).length;
        var total = document.getElementById('omr-total'), msg = document.getElementById('omr-msg');
        total.textContent = blanks ? '−' + (blanks * PENALTY).toFixed(2) : '0.00';
        total.className = blanks ? 'neg' : '';
        msg.textContent = blanks ? blanks + ' प्रश्न खाली: E भरें, वरना अंक कटेंगे' : 'कोई खाली नहीं: कोई कटौती नहीं';
      }
      rowsEl.addEventListener('click', function (e) {
        var b = e.target.closest('.bub'); if (!b) return;
        var r = +b.dataset.r, o = +b.dataset.o;
        picks[r] = picks[r] === o ? null : o;
        render();
        var again = rowsEl.querySelector('.bub[data-r="' + r + '"][data-o="' + o + '"]'); if (again) again.focus();
      });
      render();
    }
  } catch (e) { document.documentElement.classList.remove('js'); }
})();
