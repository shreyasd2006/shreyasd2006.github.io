// Page behaviour: entrance, reveals, scroll-linked type (word fill, rack focus, contact card),
// counting numbers, nav state, and the Kuṭṭaka.
(function () {
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ss = function (a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /* ---- entrance ---- */
  var ready = function () { root.classList.add('ready'); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(ready, 120); });
  setTimeout(ready, 1600);
  setTimeout(function () { if (!window.__glReady) root.classList.add('no-gl'); }, 6000);

  /* ---- reveals ---- */
  document.querySelectorAll('.flow .wrap > *, .rows li, .specs div, .el-list li').forEach(function (el) {
    if (!el.classList.contains('rows') && !el.classList.contains('specs')) el.classList.add('reveal');
  });
  document.querySelectorAll('.flow h2').forEach(function (h) { h.innerHTML = '<span class="h2m">' + h.innerHTML + '</span>'; });
  document.querySelectorAll('.rows li').forEach(function (li, i) { li.style.setProperty('--i', Math.min(i, 6)); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
      e.target.querySelectorAll && e.target.querySelectorAll('[data-count]').forEach(count);
      if (e.target.matches('[data-gauge]')) e.target.querySelectorAll('[data-count]').forEach(count);
    });
  }, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.reveal, [data-gauge]').forEach(function (el) { io.observe(el); });

  function count(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    var end = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length, suf = el.dataset.suffix || '';
    if (reduce) { el.textContent = end.toFixed(dec) + suf; return; }
    var t0 = performance.now(), dur = 1500;
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = (end * e).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---- scroll-linked type ---- */
  var fill = document.querySelector('[data-fill]'), words = [];
  if (fill) {
    fill.innerHTML = fill.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
    words = [].slice.call(fill.querySelectorAll('.w'));
  }
  var focus = document.querySelector('.focus'), rack = document.querySelector('.rack');
  var contact = document.querySelector('.contact'), card = document.querySelector('.card');
  var lastOn = -1;
  function local(sec) {
    var h = sec.offsetHeight - innerHeight; return Math.min(1, Math.max(0, (scrollY - sec.offsetTop) / Math.max(1, h)));
  }
  var hero = document.querySelector('.hero'), bands = [].slice.call(document.querySelectorAll('[data-band]'));
  var band = document.querySelector('.band'), railScale = document.querySelector('.rail-scale');
  function onScroll() {
    root.classList.toggle('scrolled', scrollY > 8);
    if (!reduce) {
      if (hero) hero.style.setProperty('--hp', Math.min(1, scrollY / (innerHeight * 0.9)).toFixed(3));
      if (band) {
        var r = band.getBoundingClientRect();
        if (r.bottom > -200 && r.top < innerHeight + 200) {
          var d = (innerHeight - r.top) * 0.45;
          bands.forEach(function (b) { var dir = +b.dataset.band; b.style.transform = 'translate3d(' + (dir < 0 ? -d : d - b.scrollWidth * 0.35).toFixed(1) + 'px,0,0)'; });
        }
      }
      if (railScale) {
        var doc = Math.max(1, document.documentElement.scrollHeight - innerHeight), pr = scrollY / doc;
        railScale.style.transform = 'translate3d(0,' + (-pr * (railScale.offsetHeight - railScale.parentNode.offsetHeight * 1)).toFixed(1) + 'px,0)';
      }
    }
    if (focus) {
      var f = local(focus);
      if (!reduce) rack.style.filter = 'blur(' + (14 * (1 - ss(0.12, 0.5, f))).toFixed(2) + 'px)';
      var on = Math.round(ss(0.35, 0.92, f) * words.length);
      if (reduce) on = words.length;
      if (on !== lastOn) { words.forEach(function (w, i) { w.classList.toggle('on', i < on); }); lastOn = on; }
    }
    if (contact && card && !root.classList.contains('no-gl')) {
      var c = local(contact), a = ss(0.56, 0.72, c);
      if (reduce) a = c > 0.4 ? 1 : 0;
      card.style.opacity = a.toFixed(3);
      card.style.transform = 'scale(' + (0.94 + 0.06 * a).toFixed(4) + ')';
      card.style.pointerEvents = a > 0.5 ? 'auto' : 'none';
    }
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---- nav state ---- */
  var links = {};
  document.querySelectorAll('.bar nav a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  var nio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      Object.keys(links).forEach(function (k) { links[k].removeAttribute('aria-current'); });
      if (links[e.target.id]) links[e.target.id].setAttribute('aria-current', 'true');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('section[id]').forEach(function (s) { nio.observe(s); });

  /* ---- Kuṭṭaka: smallest x >= 0 with (a·x + c) divisible by b ---- */
  var form = document.getElementById('kut'), out = document.getElementById('grind');
  var A = document.getElementById('ka'), B = document.getElementById('kb'), C = document.getElementById('kc');
  function egcd(a, b) {
    var x0 = 1, y0 = 0, x1 = 0, y1 = 1;
    while (b !== 0) { var q = Math.floor(a / b), t = a - q * b; a = b; b = t; t = x0 - q * x1; x0 = x1; x1 = t; t = y0 - q * y1; y0 = y1; y1 = t; }
    return [a, x0, y0];
  }
  function mod(n, m) { return ((n % m) + m) % m; }
  function read(el) {
    var v = el.value.trim(), n = /^\d{1,7}$/.test(v) ? parseInt(v, 10) : NaN;
    el.setAttribute('aria-invalid', isNaN(n) || n < 1 ? 'true' : 'false'); return n;
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function fmt(n) { return n.toLocaleString('en-IN'); }
  function run(ev) {
    if (ev) { ev.preventDefault(); document.dispatchEvent(new Event('pulverise')); }
    var a = read(A), b = read(B), c = read(C);
    out.innerHTML = '';
    if ([a, b, c].some(function (n) { return isNaN(n) || n < 1; })) {
      out.appendChild(el('p', 'err', 'Use whole numbers from 1 to 9,999,999 in all three boxes.')); return;
    }
    var x = Math.max(a, b), y = Math.min(a, b), steps = [], top = x;
    while (y > 0 && steps.length < 14) { var q = Math.floor(x / y), r = x - q * y; steps.push([x, q, y, r]); x = y; y = r; }
    steps.forEach(function (s, i) {
      var row = el('div', 'step'); row.style.animationDelay = (reduce ? 0 : i * 0.2) + 's';
      var bar = el('div', 'bar-k'); bar.style.setProperty('--w', Math.max(0.006, s[0] / top).toFixed(4));
      row.appendChild(bar);
      row.appendChild(el('code', null, fmt(s[0]) + ' = ' + s[1] + ' × ' + fmt(s[2]) + ' + ' + fmt(s[3])));
      out.appendChild(row);
    });
    var g = egcd(a, b), d = g[0];
    var ans = el('div', 'answer'); ans.style.animationDelay = (reduce ? 0 : steps.length * 0.2 + 0.2) + 's';
    if (c % d !== 0) {
      ans.innerHTML = 'No whole-number x exists.<small>The chain ends at ' + d + ', and ' + fmt(c) + ' is not a multiple of it, so the equation has no solution. Aryabhaṭa checked this first too.</small>';
    } else {
      var m = b / d, xx = mod(g[1] * (-c / d), m), yy = (a * xx + c) / b;
      ans.innerHTML = 'x = ' + fmt(xx) + '<small>' + fmt(a) + ' × ' + fmt(xx) + ' + ' + fmt(c) + ' = ' + fmt(a * xx + c) + ' = ' + fmt(b) + ' × ' + fmt(yy) +
        '. Every ' + fmt(m) + ' after that works too. The same back-substitution finds the private key in RSA.</small>';
    }
    out.appendChild(ans);
  }
  form.addEventListener('submit', run);
  var kio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { run(); kio.disconnect(); } }, { threshold: 0.4 });
  kio.observe(form);
})();
