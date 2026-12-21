/* Boot screen, letter reveal, HUD and bottom menu, archive view, clocks. No dependencies. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pad = function (n, w) { n = String(Math.max(0, Math.round(n))); while (n.length < w) n = '0' + n; return n; };

  /* ---------- Split big headings into letters (screen readers get the plain text) ---------- */
  document.querySelectorAll('[data-split]').forEach(function (el) {
    var text = el.textContent.trim();
    var shown = document.createElement('span');
    shown.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < text.length; i++) {
      var ch = document.createElement('span');
      ch.className = 'ch';
      ch.style.setProperty('--i', i);
      ch.textContent = text[i] === ' ' ? '\u00a0' : text[i];
      shown.appendChild(ch);
    }
    var plain = document.createElement('span');
    plain.className = 'visually-hidden';
    plain.textContent = text;
    el.textContent = '';
    el.appendChild(plain);
    el.appendChild(shown);
    el.classList.add('split');
  });

  /* ---------- Reveal on scroll ---------- */
  var items = document.querySelectorAll('[data-reveal], .giant.split');
  if ('IntersectionObserver' in window) {
    items.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in');
    });
    root.classList.add('reveal-ready');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Boot screen ---------- */
  function ready() { requestAnimationFrame(function () { root.classList.add('ready'); }); }
  var boot = document.getElementById('boot');
  if (root.classList.contains('boot') && boot) {
    var num = document.getElementById('boot-n');
    var start = performance.now();
    var DURATION = 1100;
    (function tick(now) {
      var p = Math.min(1, (now - start) / DURATION);
      num.textContent = pad(100 * (1 - Math.pow(1 - p, 3)), 3);
      if (p < 1) return requestAnimationFrame(tick);
      boot.classList.add('out');
      ready();
      setTimeout(function () { root.classList.remove('boot'); }, 550);
    })(start);
  } else {
    ready();
  }

  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Archive grid / list ---------- */
  var list = document.getElementById('project-list');
  document.querySelectorAll('[data-view]').forEach(function (btn) {
    if (btn === list) return;
    btn.addEventListener('click', function () {
      list.setAttribute('data-view', btn.dataset.view);
      document.querySelectorAll('button[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
    });
  });

  /* ---------- HUD: scroll percent, chapter, next ---------- */
  var sections = [].slice.call(document.querySelectorAll('[data-chapter]'));
  var chapters = [];
  sections.forEach(function (s) { if (chapters.indexOf(s.dataset.chapter) < 0) chapters.push(s.dataset.chapter); });
  var hud = {
    pct: document.getElementById('hud-pct'), scroll: document.getElementById('hud-scroll'), total: document.getElementById('hud-total'),
    num: document.getElementById('hud-num'), name: document.getElementById('hud-name'), next: document.getElementById('hud-next'),
    layers: document.querySelectorAll('.hud-stack path')
  };
  var dock = document.querySelector('.dock');
  var dockLinks = {};
  sections.forEach(function (sec) {
    var id = sec.dataset.chapter === 'Home' ? 'top' : sec.id;
    var a = dock && dock.querySelector('a[href="#' + id + '"]');
    if (a && !dockLinks[sec.dataset.chapter]) dockLinks[sec.dataset.chapter] = a;
  });
  var activeLink = null;
  function markDock(chapter) {
    var a = dockLinks[chapter];
    if (!a || a === activeLink) return;
    if (activeLink) activeLink.removeAttribute('aria-current');
    a.setAttribute('aria-current', 'true');
    activeLink = a;
    // On narrow screens the dock scrolls sideways: keep the current item in view.
    if (dock.scrollWidth > dock.clientWidth) dock.scrollTo({ left: a.offsetLeft - dock.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
  }
  var hudQueued = false;
  function updateHud() {
    hudQueued = false;
    var max = Math.max(1, root.scrollHeight - window.innerHeight);
    var y = window.scrollY;
    var current = sections[0];
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= window.innerHeight * 0.45) current = sections[i];
    }
    var idx = chapters.indexOf(current.dataset.chapter);
    markDock(current.dataset.chapter);
    hud.pct.textContent = pad((y / max) * 100, 3);
    hud.scroll.textContent = pad(y, 5);
    hud.total.textContent = pad(max, 5);
    hud.num.textContent = pad(idx + 1, 2);
    hud.name.textContent = chapters[idx];
    hud.next.textContent = chapters[idx + 1] || 'Top';
    hud.layers.forEach(function (l, j) { l.classList.toggle('on', j === hud.layers.length - 1 - idx); });
  }
  if (hud.pct) {
    window.addEventListener('scroll', function () { if (!hudQueued) { hudQueued = true; requestAnimationFrame(updateHud); } }, { passive: true });
    window.addEventListener('resize', updateHud);
    updateHud();
  }

  /* ---------- Local clocks (IST) ---------- */
  var clocks = document.querySelectorAll('.clock');
  if (clocks.length) {
    var fmt;
    try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }); } catch (e) {}
    var paint = function () { if (fmt) { var t = fmt.format(new Date()) + ' IST'; clocks.forEach(function (c) { c.textContent = t; }); } };
    paint();
    setInterval(paint, 1000);
  }
})();
