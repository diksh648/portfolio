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

  /* ---------- GitHub repositories (live) ---------- */
  var ghGrid = document.getElementById('ghGrid');
  if (ghGrid) {
    var GH_USER = 'diksh648';
    var GH_SHOW = 6;
    var LANG_COLORS = {
      JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572a5', HTML: '#e34c26',
      CSS: '#563d7c', Java: '#b07219', 'Jupyter Notebook': '#da5b0b', C: '#555555', 'C++': '#f34b7d'
    };
    var ghAll = document.getElementById('ghAll');
    var ghNote = document.getElementById('ghNote');
    var ghCountEl = document.getElementById('ghCount');

    var ghText = function (id, value) {
      var el = document.getElementById(id);
      if (el) el.textContent = String(value);
    };
    var esc = function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
      });
    };
    var fmtDay = function (iso) {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      try {
        return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d);
      } catch (e) {
        return d.toISOString().slice(0, 10);
      }
    };
    var timeAgo = function (iso) {
      var t = new Date(iso).getTime();
      if (isNaN(t)) return '';
      var days = Math.floor((Date.now() - t) / 86400000);
      if (days <= 0) return 'today';
      if (days === 1) return 'yesterday';
      if (days < 30) return days + ' days ago';
      var months = Math.floor(days / 30.44);
      if (months < 12) return months === 1 ? '1 month ago' : months + ' months ago';
      var years = Math.floor(months / 12);
      return years === 1 ? '1 year ago' : years + ' years ago';
    };
    var ghCardHtml = function (repo) {
      var lang = repo.language;
      var langHtml = lang
        ? '<span class="gh-lang"><i class="gh-dot" style="background:' + esc(LANG_COLORS[lang] || '#8e8e8e') + '" aria-hidden="true"></i>' + esc(lang) + '</span>'
        : '<span class="gh-lang">No language</span>';
      var starHtml = repo.stargazers_count
        ? '<span class="gh-star"><svg class="icon" aria-hidden="true"><use href="#i-star"/></svg>' + esc(repo.stargazers_count) + '</span>'
        : '';
      return '<li class="gh-card">' +
        '<a class="gh-card-head" href="' + esc(repo.html_url) + '" target="_blank" rel="noopener">' +
        '<svg class="icon" aria-hidden="true"><use href="#i-github"/></svg>' +
        '<span class="gh-repo-name">' + esc(repo.name) + '</span>' +
        '<svg class="icon gh-arrow" aria-hidden="true"><use href="#i-arrow-ur"/></svg>' +
        '</a>' +
        '<p class="gh-desc">' + (repo.description ? esc(repo.description) : 'No description yet.') + '</p>' +
        '<div class="gh-meta">' + langHtml + starHtml + '<span>Updated ' + esc(timeAgo(repo.pushed_at)) + '</span></div>' +
        '</li>';
    };
    var ghRender = function (data) {
      var own = data.filter(function (r) {
        return r && r.name && !r.fork && r.name.toLowerCase() !== GH_USER;
      });
      if (!own.length) return;
      own.sort(function (a, b) {
        return new Date(b.pushed_at || 0).getTime() - new Date(a.pushed_at || 0).getTime();
      });
      var top = own.slice(0, GH_SHOW);
      ghGrid.innerHTML = top.map(ghCardHtml).join('');
      var stars = 0;
      var langs = {};
      own.forEach(function (r) {
        stars += r.stargazers_count || 0;
        if (r.language) langs[r.language] = 1;
      });
      ghText('ghRepos', own.length);
      ghText('ghStars', stars);
      ghText('ghLangs', Object.keys(langs).length);
      ghText('ghLast', fmtDay(own[0].pushed_at));
      if (ghCountEl) ghCountEl.textContent = '(' + String(top.length).padStart(2, '0') + ')';
      if (ghAll) {
        ghAll.href = 'https://github.com/' + GH_USER + '?tab=repositories';
        ghAll.firstChild.textContent = 'All ' + own.length + ' repositories ';
      }
      if (ghNote) {
        ghNote.textContent = 'Live from GitHub — refreshed each time this page loads.';
        ghNote.classList.add('is-live');
      }
    };

    if ('fetch' in window) {
      fetch('https://api.github.com/users/' + GH_USER + '/repos?per_page=100&sort=pushed', {
        headers: { Accept: 'application/vnd.github+json' }
      })
        .then(function (res) {
          if (!res.ok) throw new Error('GitHub ' + res.status);
          return res.json();
        })
        .then(function (data) {
          if (Array.isArray(data)) ghRender(data);
        })
        .catch(function () { /* keep the saved snapshot */ });
    }
  }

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
