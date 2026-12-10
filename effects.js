/* ===== Animations & Effects (safe: page works even if this fails) ===== */
(function () {
  try {
    document.documentElement.classList.add('js');

    // Scroll progress bar
    var bar = document.getElementById('scroll-progress');
    function onScroll() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    // Hero effects class
    var hero = document.querySelector('section.bg-gradient-to-b');
    if (hero) hero.classList.add('hero-fx');

    // Scroll reveal (staggered)
    var sel = 'main article, main details, main section h2, main .overflow-x-auto, main .grid > div, section .bg-blue-50\\/80';
    var els = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (el) {
      return !(hero && hero.contains(el)) && !el.closest('[role="dialog"]');
    });
    els.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = ((i % 4) * 90) + 'ms';
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      els.forEach(function (el) { io.observe(el); });
    } else { els.forEach(function (el) { el.classList.add('in'); }); }
    // Fallback: never leave content hidden
    setTimeout(function () { els.forEach(function (el) { el.classList.add('in'); }); }, 4000);

    // Exam countdown (14 Jan 2027, 9:00 AM IST)
    var target = new Date('2027-01-14T09:00:00+05:30').getTime();
    var ids = ['cd-d', 'cd-h', 'cd-m', 'cd-s'], last = {};
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function tick() {
      var diff = target - Date.now(), box = document.getElementById('exam-countdown');
      if (!box) return;
      if (diff <= 0) { box.innerHTML = '<span class="text-amber-300 font-bold text-sm">CET परीक्षा शुरू हो चुकी है — सभी को शुभकामनाएं!</span>'; return; }
      var v = [Math.floor(diff / 864e5), Math.floor(diff % 864e5 / 36e5), Math.floor(diff % 36e5 / 6e4), Math.floor(diff % 6e4 / 1e3)];
      ids.forEach(function (id, k) {
        var el = document.getElementById(id), s = k === 0 ? String(v[k]) : pad(v[k]);
        if (el && last[id] !== s) { el.textContent = s; el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); last[id] = s; }
      });
    }
    tick(); setInterval(tick, 1000);
  } catch (e) { document.documentElement.classList.remove('js'); }
})();
