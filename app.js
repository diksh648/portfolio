/* Diksha Sharma — Portfolio interactions */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- Live IST clock ---------- */
  var timeEl = document.getElementById('istTime');
  if (timeEl) {
    var fmt;
    try {
      fmt = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch (e) {
      fmt = null;
    }
    var tick = function () {
      if (!fmt) return;
      timeEl.textContent = fmt.format(new Date()).replace(/\u202f|\u00a0/g, ' ').toUpperCase();
    };
    tick();
    window.setInterval(tick, 5000);
  }

  /* ---------- Footer year ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Header + scroll progress ---------- */
  var header = document.getElementById('siteHeader');
  var ticker = document.querySelector('.ticker');
  var scrollBar = document.getElementById('scrollBar');
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var y = window.scrollY || window.pageYOffset;
      var threshold = ticker ? ticker.offsetHeight - 4 : 24;
      if (header) header.classList.toggle('is-scrolled', y > threshold);
      if (scrollBar) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var p = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
        scrollBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---------- Overlay menu ---------- */
  var menuBtn = document.getElementById('menuBtn');
  var menuOverlay = document.getElementById('menuOverlay');
  var lastFocus = null;

  function setMenu(open) {
    if (!menuBtn || !menuOverlay) return;
    if (open) {
      lastFocus = document.activeElement;
      menuOverlay.hidden = false;
      void menuOverlay.offsetWidth;
      menuOverlay.classList.add('is-open');
      document.body.classList.add('menu-open');
      menuBtn.setAttribute('aria-expanded', 'true');
      menuBtn.setAttribute('aria-label', 'Close menu');
      var first = menuOverlay.querySelector('a');
      if (first) window.setTimeout(function () { first.focus(); }, 60);
    } else {
      menuOverlay.classList.remove('is-open');
      document.body.classList.remove('menu-open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', 'Open menu');
      window.setTimeout(function () { menuOverlay.hidden = true; }, 320);
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    }
  }
  if (menuBtn && menuOverlay) {
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    menuOverlay.addEventListener('click', function (ev) {
      if (ev.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') setMenu(false);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var canObserve = 'IntersectionObserver' in window && !reduceMotion.matches;

  if (canObserve) {
    reveals.forEach(function (el) {
      var parent = el.parentElement;
      if (!parent) return;
      var sibs = Array.prototype.filter.call(parent.children, function (c) {
        return c.classList.contains('reveal');
      });
      var idx = sibs.indexOf(el);
      if (idx > 0) el.style.setProperty('--d', Math.min(idx, 4) * 70 + 'ms');
    });

    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });

    reveals.forEach(function (el) { revealIO.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Stat count-up ---------- */
  var statNums = Array.prototype.slice.call(document.querySelectorAll('.stat-num[data-count]'));

  function animateStat(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var pad = parseInt(el.getAttribute('data-pad'), 10) || 0;
    var duration = 1100;
    var start = null;

    function frame(now) {
      if (start === null) start = now;
      var p = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased)).padStart(pad, '0');
      if (p < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  if (statNums.length) {
    if (canObserve) {
      statNums.forEach(function (el) {
        var pad = parseInt(el.getAttribute('data-pad'), 10) || 0;
        el.textContent = ''.padStart(pad, '0');
      });
      var statIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateStat(entry.target);
            statIO.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });
      statNums.forEach(function (el) { statIO.observe(el); });
    }
  }

  /* ---------- Accordions (skills + FAQ) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-accordion]'), function (acc) {
    var items = Array.prototype.slice.call(acc.querySelectorAll('.acc-item'));

    items.forEach(function (item) {
      var btn = item.querySelector('.acc-trigger');
      if (!btn) return;
      btn.addEventListener('click', function () {
        var isOpen = item.classList.contains('is-open');
        if (isOpen) {
          item.classList.remove('is-open');
          btn.setAttribute('aria-expanded', 'false');
          return;
        }
        items.forEach(function (other) {
          if (other === item) return;
          other.classList.remove('is-open');
          var ob = other.querySelector('.acc-trigger');
          if (ob) ob.setAttribute('aria-expanded', 'false');
        });
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      });
    });
  });

  /* ---------- Hero portrait tilt ---------- */
  var visual = document.getElementById('heroVisual');
  if (visual && finePointer.matches && !reduceMotion.matches) {
    var STRENGTH = 5;
    visual.addEventListener('pointermove', function (ev) {
      var r = visual.getBoundingClientRect();
      var px = (ev.clientX - r.left) / r.width - 0.5;
      var py = (ev.clientY - r.top) / r.height - 0.5;
      visual.style.setProperty('--ry', (px * STRENGTH * 2).toFixed(2) + 'deg');
      visual.style.setProperty('--rx', (-py * STRENGTH * 2).toFixed(2) + 'deg');
    });
    visual.addEventListener('pointerleave', function () {
      visual.style.setProperty('--ry', '0deg');
      visual.style.setProperty('--rx', '0deg');
    });
  }
})();
