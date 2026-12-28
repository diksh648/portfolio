/* Diksha Sharma — Portfolio interactions */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- Intro curtain ---------- */
  var intro = document.getElementById('intro');
  if (intro && root.classList.contains('intro-on')) {
    document.body.classList.add('intro-lock');
    var introUnlock = function () {
      document.body.classList.remove('intro-lock');
    };
    var introEnd = function () {
      introUnlock();
      if (intro && intro.parentNode) intro.parentNode.removeChild(intro);
      intro = null;
    };
    window.setTimeout(introUnlock, 1700);
    window.setTimeout(introEnd, 2650);
    window.addEventListener('pageshow', function (ev) {
      if (ev.persisted) introEnd();
    });
  } else if (intro && intro.parentNode) {
    intro.parentNode.removeChild(intro);
  }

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
  var heroSection = document.getElementById('top');
  var heroInner = heroSection ? heroSection.querySelector('.container') : null;
  var band = document.querySelector('.band');
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var y = window.scrollY || window.pageYOffset;
      var vh = window.innerHeight || 1;
      var threshold = ticker ? ticker.offsetHeight - 4 : 24;
      if (header) header.classList.toggle('is-scrolled', y > threshold);
      if (scrollBar) {
        var max = document.documentElement.scrollHeight - vh;
        var p = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
        scrollBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
      if (!reduceMotion.matches) {
        /* hero fades and lifts away as it scrolls out */
        if (heroInner && heroSection) {
          var hp = Math.min(Math.max(y / ((heroSection.offsetHeight || 1) * 0.82), 0), 1);
          if (hp > 0.001) {
            heroInner.style.transform = 'translate3d(0,' + (-hp * 96).toFixed(2) + 'px,0) scale(' + (1 - hp * 0.08).toFixed(4) + ')';
            heroInner.style.opacity = (1 - hp).toFixed(3);
          } else {
            heroInner.style.transform = '';
            heroInner.style.opacity = '';
          }
        }
        /* orange band slides up at the end of the page */
        if (band) {
          var br = band.getBoundingClientRect();
          var bp = Math.min(Math.max((vh - br.top) / (br.height || 1), 0), 1);
          band.style.transform = 'translate3d(0,' + ((1 - bp) * 64).toFixed(1) + 'px,0)';
          band.style.opacity = bp.toFixed(3);
        }
        onJourneyScroll();
        updateWords();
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

  /* ---------- Word-by-word highlight + split headings ---------- */
  var wordSets = [];
  if (!reduceMotion.matches) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-words]'), function (el) {
      var stage = el.closest('[data-words-stage]') || el;
      var words = (el.textContent || '').trim().split(/\s+/);
      if (!words.length) return;
      el.textContent = '';
      words.forEach(function (word, i) {
        if (i) el.appendChild(document.createTextNode(' '));
        var span = document.createElement('span');
        span.className = 'w';
        span.textContent = word;
        el.appendChild(span);
      });
      el.classList.add('words');
      wordSets.push({ stage: stage, spans: Array.prototype.slice.call(el.querySelectorAll('.w')), lit: -1 });
    });
  }

  function updateWords() {
    if (!wordSets || !wordSets.length) return;
    var vh = window.innerHeight || 1;
    for (var i = 0; i < wordSets.length; i++) {
      var set = wordSets[i];
      var r = set.stage.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      var total = set.stage.offsetHeight - vh;
      var p;
      if (total > 40) p = Math.min(Math.max(-r.top / total, 0), 1);
      else p = Math.min(Math.max((vh * 0.82 - r.top) / (vh * 0.55), 0), 1);
      var n = set.spans.length;
      var lit = p <= 0 ? 0 : (p >= 1 ? n : Math.ceil(p * n));
      if (lit === set.lit) continue;
      for (var j = 0; j < n; j++) set.spans[j].classList.toggle('on', j < lit);
      set.lit = lit;
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-split]'), function (el) {
    var words = (el.textContent || '').trim().replace(/\s+/g, ' ').split(' ');
    if (!words.length || !words[0]) return;
    el.textContent = '';
    words.forEach(function (word, i) {
      if (i) el.appendChild(document.createTextNode(' '));
      var wrap = document.createElement('span');
      wrap.className = 'tw';
      var inner = document.createElement('span');
      inner.className = 'tw-i';
      inner.style.setProperty('--i', String(i));
      inner.textContent = word;
      wrap.appendChild(inner);
      el.appendChild(wrap);
    });
    el.classList.add('split-title');
  });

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

  /* ---------- Journey pinned horizontal scroll (desktop) ---------- */
  var journeyScroll = document.getElementById('journeyScroll');
  var journeyTrack = document.getElementById('journeyTrack');
  var journeyMQ = window.matchMedia('(min-width: 900px)');
  var journeyMax = 0;

  function onJourneyScroll() {
    if (!journeyScroll || !journeyTrack || !journeyMax) return;
    var top = journeyScroll.getBoundingClientRect().top;
    var shift = Math.min(Math.max(-top, 0), journeyMax);
    journeyTrack.style.transform = 'translate3d(' + (-shift).toFixed(1) + 'px,0,0)';
  }

  function layoutJourney() {
    if (!journeyScroll || !journeyTrack) return;
    if (!journeyMQ.matches || reduceMotion.matches) {
      journeyScroll.classList.remove('is-h');
      journeyScroll.style.height = '';
      journeyTrack.style.transform = '';
      journeyMax = 0;
      return;
    }
    journeyScroll.classList.add('is-h');
    Array.prototype.forEach.call(journeyScroll.querySelectorAll('.reveal'), function (el) {
      el.classList.add('is-in');
    });
    var viewW = document.documentElement.clientWidth || window.innerWidth;
    journeyMax = Math.max(0, Math.ceil(journeyTrack.scrollWidth - viewW));
    journeyScroll.style.height = (window.innerHeight + journeyMax) + 'px';
    onJourneyScroll();
  }

  if (journeyScroll && journeyTrack) {
    layoutJourney();
    window.addEventListener('load', layoutJourney);
    window.addEventListener('resize', function () {
      window.requestAnimationFrame(layoutJourney);
    });
    if (journeyMQ.addEventListener) journeyMQ.addEventListener('change', layoutJourney);
    else if (journeyMQ.addListener) journeyMQ.addListener(layoutJourney);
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

  /* ---------- Hero canvas: animated particle field ---------- */
  var heroCanvas = document.getElementById('heroCanvas');
  if (heroCanvas) {
    var cctx = heroCanvas.getContext('2d');
    var cw = 0, ch = 0, cdpr = 1;
    var pointer = { x: 0, y: 0, active: false };
    var COUNT = reduceMotion.matches ? 28 : 72;
    var particles = [];

    function resizeCanvas() {
      cdpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = heroCanvas.clientWidth || 1;
      ch = heroCanvas.clientHeight || 1;
      heroCanvas.width = Math.round(cw * cdpr);
      heroCanvas.height = Math.round(ch * cdpr);
      cctx.setTransform(cdpr, 0, 0, cdpr, 0, 0);
      if (!particles.length) {
        for (var i = 0; i < COUNT; i++) {
          particles.push({
            x: Math.random() * cw,
            y: Math.random() * ch,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35,
            r: 1.2 + Math.random() * 1.6,
            a: 0.35 + Math.random() * 0.45
          });
        }
      }
      pointer.x = cw / 2;
      pointer.y = ch / 2;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    heroCanvas.addEventListener('pointermove', function (ev) {
      var r = heroCanvas.getBoundingClientRect();
      pointer.x = ev.clientX - r.left;
      pointer.y = ev.clientY - r.top;
      pointer.active = true;
    });
    heroCanvas.addEventListener('pointerleave', function () {
      pointer.active = false;
    });

    var LINK_DIST = 110;
    function drawFrame() {
      cctx.clearRect(0, 0, cw, ch);

      // soft radial glow in the centre
      var g = cctx.createRadialGradient(cw * 0.5, ch * 0.5, 0, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.62);
      g.addColorStop(0, 'rgba(255, 73, 37, 0.16)');
      g.addColorStop(0.45, 'rgba(255, 73, 37, 0.05)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      cctx.fillStyle = g;
      cctx.fillRect(0, 0, cw, ch);

      // update particles
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        if (pointer.active) {
          var dx = pointer.x - p.x;
          var dy = pointer.y - p.y;
          var d = Math.hypot(dx, dy) || 1;
          if (d < 120) {
            p.vx += (dx / d) * 0.012;
            p.vy += (dy / d) * 0.012;
          }
        }
        // gentle drift toward centre
        p.vx += (cw * 0.5 - p.x) * 0.00002;
        p.vy += (ch * 0.5 - p.y) * 0.00002;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) { p.x = 0; p.vx *= -0.6; }
        if (p.x > cw) { p.x = cw; p.vx *= -0.6; }
        if (p.y < 0) { p.y = 0; p.vy *= -0.6; }
        if (p.y > ch) { p.y = ch; p.vy *= -0.6; }
      }

      // links
      cctx.lineWidth = 1;
      for (var i = 0; i < particles.length; i++) {
        for (var j = i + 1; j < particles.length; j++) {
          var a = particles[i], b = particles[j];
          var dd = Math.hypot(a.x - b.x, a.y - b.y);
          if (dd < LINK_DIST) {
            var alpha = (1 - dd / LINK_DIST) * 0.22;
            cctx.strokeStyle = 'rgba(255, 106, 72, ' + alpha.toFixed(3) + ')';
            cctx.beginPath();
            cctx.moveTo(a.x, a.y);
            cctx.lineTo(b.x, b.y);
            cctx.stroke();
          }
        }
      }

      // particles
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        cctx.fillStyle = 'rgba(244, 244, 242, ' + p.a.toFixed(3) + ')';
        cctx.beginPath();
        cctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        cctx.fill();
      }

      // bright core
      var core = cctx.createRadialGradient(cw * 0.5, ch * 0.5, 0, cw * 0.5, ch * 0.5, 46);
      core.addColorStop(0, 'rgba(255, 73, 37, 0.85)');
      core.addColorStop(0.5, 'rgba(255, 73, 37, 0.25)');
      core.addColorStop(1, 'rgba(255, 73, 37, 0)');
      cctx.fillStyle = core;
      cctx.beginPath();
      cctx.arc(cw * 0.5, ch * 0.5, 46, 0, Math.PI * 2);
      cctx.fill();
    }

    drawFrame();
    if (!reduceMotion.matches) {
      (function loop() {
        drawFrame();
        window.requestAnimationFrame(loop);
      })();
    }
  }

  /* ---------- Contact terminal: animated code typing ---------- */
  var termCode = document.getElementById('termCode');
  if (termCode) {
    var termLines = [
      '<span class="term-kw">import</span> { ChatOpenAI } <span class="term-kw">from</span> <span class="term-str">"@langchain/openai"</span>;',
      '<span class="term-kw">import</span> { z } <span class="term-kw">from</span> <span class="term-str">"zod"</span>;',
      '',
      '<span class="term-kw">const</span> Lead = z.object({',
      '  name: z.string(),',
      '  budget: z.number(),',
      '  need: z.string(),',
      '});',
      '',
      '<span class="term-kw">export async function</span> <span class="term-fn">qualifyLead</span>(message) {',
      '  <span class="term-kw">const</span> model = <span class="term-kw">new</span> ChatOpenAI({ model: <span class="term-str">"gpt-4o-mini"</span> });',
      '  <span class="term-kw">const</span> chain = model.withStructuredOutput(Lead);',
      '  <span class="term-kw">return</span> chain.invoke([',
      '    { role: <span class="term-str">"system"</span>, content: <span class="term-str">"Extract lead details."</span> },',
      '    { role: <span class="term-str">"user"</span>, content: message },',
      '  ]);',
      '}'
    ];

    function renderTerminal(linesToShow) {
      termCode.innerHTML = linesToShow.join('\n') + '<span class="term-caret"></span>';
    }

    if (reduceMotion.matches) {
      renderTerminal(termLines);
    } else {
      var tIndex = 0;
      var shown = [];
      function typeNext() {
        if (tIndex >= termLines.length) {
          window.setTimeout(function () {
            shown = [];
            tIndex = 0;
            termCode.innerHTML = '<span class="term-caret"></span>';
            window.setTimeout(typeNext, 400);
          }, 2400);
          return;
        }
        shown.push(termLines[tIndex]);
        tIndex++;
        renderTerminal(shown);
        window.setTimeout(typeNext, 110 + Math.random() * 90);
      }
      termCode.innerHTML = '<span class="term-caret"></span>';
      window.setTimeout(typeNext, 600);
    }
  }
})();

/* Card-over-card stacking for the work (project) cards */
(function () {
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cards = Array.prototype.slice.call(document.querySelectorAll('.work-card'));
  if (!cards.length) return;
  if (reduceMotion) return;
  var stickyTop = 96;
  var raf = null;
  function update() {
    raf = null;
    cards.forEach(function (card, i) {
      var next = cards[i + 1];
      if (!next) { card.classList.remove('is-covered'); return; }
      var nextTop = next.getBoundingClientRect().top;
      card.classList.toggle('is-covered', nextTop <= stickyTop + 6);
    });
  }
  function onScroll() {
    if (raf) return;
    raf = requestAnimationFrame(update);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();
