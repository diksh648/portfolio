/* ==========================================================================
   Diksha Sharma — Portfolio interactions
   Plain JavaScript. No dependencies, no build step.
   ========================================================================== */

(() => {
  "use strict";

  document.documentElement.classList.add("js");

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = motionQuery.matches;

  /* ------------------------------------------------------------------------
     Intro screen
     ------------------------------------------------------------------------ */

  const intro = $("#intro");
  if (intro) {
    if (reduceMotion) {
      intro.remove();
    } else {
      const root = document.documentElement;
      root.classList.add("intro-running");
      let introDone = false;
      const finishIntro = () => {
        if (introDone) return;
        introDone = true;
        intro.remove();
        root.classList.remove("intro-running");
      };
      const onIntroMotionChange = (event) => {
        if (event.matches) finishIntro();
      };
      if (motionQuery.addEventListener) motionQuery.addEventListener("change", onIntroMotionChange);
      else if (motionQuery.addListener) motionQuery.addListener(onIntroMotionChange);
      intro.addEventListener("animationend", (event) => {
        if (event.animationName === "introExit") finishIntro();
      });
      window.setTimeout(finishIntro, 3200);
    }
  }

  /* ------------------------------------------------------------------------
     Mobile navigation
     ------------------------------------------------------------------------ */

  const nav = $("#primaryNav");
  const navToggle = $("#navToggle");
  const navToggleText = navToggle ? $(".nav-toggle-text", navToggle) : null;

  const setMenu = (open) => {
    if (!nav || !navToggle) return;
    nav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    if (navToggleText) navToggleText.textContent = open ? "Close" : "Menu";
    document.body.classList.toggle("menu-open", open);
  };

  if (nav && navToggle) {
    navToggle.addEventListener("click", () => {
      setMenu(!nav.classList.contains("is-open"));
    });

    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) setMenu(false);
    });

    document.addEventListener("click", (event) => {
      if (!nav.classList.contains("is-open")) return;
      if (event.target.closest("#primaryNav") || event.target.closest("#navToggle")) return;
      setMenu(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setMenu(false);
        navToggle.focus();
      }
    });

    const desktopQuery = window.matchMedia("(min-width: 901px)");
    const closeOnDesktop = (event) => {
      if (event.matches) setMenu(false);
    };
    if (desktopQuery.addEventListener) desktopQuery.addEventListener("change", closeOnDesktop);
    else if (desktopQuery.addListener) desktopQuery.addListener(closeOnDesktop);
  }

  /* ------------------------------------------------------------------------
     Scroll reveals
     ------------------------------------------------------------------------ */

  const revealElements = $$("[data-reveal]");
  let revealObserver = null;

  const revealAll = () => {
    revealElements.forEach((element) => element.classList.add("is-visible"));
  };

  if (!("IntersectionObserver" in window)) {
    revealAll();
  } else if (reduceMotion) {
    revealAll();
  } else {
    revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -7% 0px" }
    );
    revealElements.forEach((element) => revealObserver.observe(element));
  }

  /* ------------------------------------------------------------------------
     Hero character: gaze on a 5 x 3 grid, spring physics, wave and poses
     ------------------------------------------------------------------------ */

  let updateHeroScroll = () => {};

  const hero = $("#home");
  const visual = $("#heroVisual");
  const stage = $("#heroStage");
  const avatar = $("#avatar");
  const bubbleText = $("#bubbleText");
  const stageStatus = $("#stageStatus");

  if (hero && visual && stage && avatar && bubbleText) {
    const head = $("#head", avatar);
    const hairBack = $("#hairBack", avatar);
    const character = $("#character", avatar);
    const pupils = $$(".pupils", avatar);
    const poseChips = $$("[data-character]");

    // 5 columns x 3 rows. Index = row * 5 + column. Index 7 is the centre.
    const CELL_MESSAGES = [
      "Up-left? That's where big ideas usually start.",
      "You're looking high — plenty of room for a new idea.",
      "Right up there is the next thing to build.",
      "I'm following you — keep exploring.",
      "Up and to the right: room for a new idea.",
      "To the left: my email is easy to find.",
      "A little left — my LinkedIn is in the hero too.",
      "Hi, I'm Diksha. Move your cursor and I'll follow along.",
      "A little right — scroll down for my projects.",
      "To the right: that's where the good stuff is.",
      "Down-left? My resume is one click away.",
      "Looking down — that's where the projects live.",
      "Click the stage and I'll wave hello.",
      "Almost at the projects — keep going.",
      "Down-right leads straight to my work.",
    ];

    const POSE_MESSAGES = {
      wave: "Hi there! Want to build something together?",
      think: "Let me think about that for a second…",
      point: "The projects are right below — take a look.",
    };

    const makeSpring = () => ({ x: 0, v: 0 });
    const gazeX = makeSpring();
    const gazeY = makeSpring();
    const tiltX = makeSpring();
    const tiltY = makeSpring();
    const scrollSpring = makeSpring();

    const gazeTarget = { x: 0, y: 0 };
    const tiltTarget = { x: 0, y: 0 };
    const scrollTarget = { x: 0 };

    let currentCell = 7;
    let hoverPose = null;
    let lockPose = null;
    let lockTimer = 0;
    let rafId = 0;
    let lastTime = 0;

    let lastBubbleText = bubbleText.textContent;

    const updateBubble = (text) => {
      if (!text || text === lastBubbleText) return;
      lastBubbleText = text;
      bubbleText.textContent = text;
      if (!reduceMotion && typeof bubbleText.animate === "function") {
        bubbleText.animate(
          [
            { opacity: 0.25, transform: "translateY(5px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 280, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
        );
      }
    };

    const announce = (text) => {
      if (!stageStatus) return;
      stageStatus.textContent = "";
      window.setTimeout(() => {
        stageStatus.textContent = text;
      }, 40);
    };

    const stepSpring = (spring, target, stiffness, damping, dt) => {
      spring.v += ((target - spring.x) * stiffness - spring.v * damping) * dt;
      spring.x += spring.v * dt;
    };

    const applyVisual = () => {
      const hx = gazeX.x;
      const hy = gazeY.x;
      const sp = scrollSpring.x;

      stage.style.setProperty("--tilt-x", hx.toFixed(4));
      stage.style.setProperty("--tilt-y", hy.toFixed(4));
      stage.style.setProperty("--scroll-px", `${(sp * 0.65).toFixed(2)}px`);
      stage.style.setProperty("--scroll-tilt", `${(-sp * 0.03).toFixed(3)}deg`);
      visual.style.setProperty("--parallax", `${sp.toFixed(2)}px`);

      if (head) {
        head.setAttribute(
          "transform",
          `translate(${(hx * 9).toFixed(2)} ${(hy * 6).toFixed(2)}) rotate(${(hx * 4.2 - sp * 0.05).toFixed(2)} 320 334)`
        );
      }
      if (hairBack) {
        hairBack.setAttribute("transform", `translate(${(-hx * 4).toFixed(2)} ${(-hy * 2.5).toFixed(2)})`);
      }
      if (character) {
        character.style.transform = `translate(${(hx * 5).toFixed(2)}px, 0px) rotate(${(hx * 1.1 + sp * 0.045).toFixed(2)}deg)`;
      }
      pupils.forEach((pupil) => {
        pupil.setAttribute("transform", `translate(${(hx * 5.2).toFixed(2)} ${(hy * 2.8).toFixed(2)})`);
      });
    };

    function tick(now) {
      rafId = 0;
      if (reduceMotion) return;

      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      stepSpring(gazeX, gazeTarget.x, 92, 13.5, dt);
      stepSpring(gazeY, gazeTarget.y, 92, 13.5, dt);
      stepSpring(tiltX, tiltTarget.x, 68, 12.5, dt);
      stepSpring(tiltY, tiltTarget.y, 68, 12.5, dt);
      stepSpring(scrollSpring, scrollTarget.x, 52, 11.5, dt);

      applyVisual();

      const moving =
        Math.abs(gazeX.x - gazeTarget.x) > 0.0005 ||
        Math.abs(gazeX.v) > 0.0005 ||
        Math.abs(gazeY.x - gazeTarget.y) > 0.0005 ||
        Math.abs(gazeY.v) > 0.0005 ||
        Math.abs(tiltX.x - tiltTarget.x) > 0.0005 ||
        Math.abs(tiltX.v) > 0.0005 ||
        Math.abs(tiltY.x - tiltTarget.y) > 0.0005 ||
        Math.abs(tiltY.v) > 0.0005 ||
        Math.abs(scrollSpring.x - scrollTarget.x) > 0.02 ||
        Math.abs(scrollSpring.v) > 0.02;

      if (moving) rafId = window.requestAnimationFrame(tick);
    }

    const ensureTick = () => {
      if (reduceMotion || rafId) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const applyPose = () => {
      const pose = hoverPose || lockPose || "default";
      avatar.dataset.pose = pose;
      poseChips.forEach((chip) => {
        chip.classList.toggle("is-active", chip.dataset.character === pose);
      });
      if (hoverPose || lockPose) {
        updateBubble(POSE_MESSAGES[pose]);
      } else {
        updateBubble(CELL_MESSAGES[currentCell]);
      }
    };

    const lockPoseFor = (pose, duration = 2600) => {
      window.clearTimeout(lockTimer);
      lockPose = pose;
      applyPose();
      announce(pose === "wave" ? "Diksha waves hello." : `Diksha strikes the ${pose} pose.`);
      lockTimer = window.setTimeout(() => {
        lockPose = null;
        applyPose();
      }, duration);
    };

    const resetHeroMotion = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
      [gazeX, gazeY, tiltX, tiltY, scrollSpring].forEach((spring) => {
        spring.x = 0;
        spring.v = 0;
      });
      gazeTarget.x = 0;
      gazeTarget.y = 0;
      tiltTarget.x = 0;
      tiltTarget.y = 0;
      scrollTarget.x = 0;
      currentCell = 7;
      applyVisual();
      if (hoverPose || lockPose) updateBubble(POSE_MESSAGES[hoverPose || lockPose]);
      else updateBubble(CELL_MESSAGES[7]);
    };

    // Pose chips: hover, focus and click all work. `data-character` is the hook.
    poseChips.forEach((chip) => {
      const pose = chip.dataset.character;

      chip.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch") return;
        window.clearTimeout(lockTimer);
        lockPose = null;
        hoverPose = pose;
        applyPose();
      });

      chip.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "touch") return;
        if (hoverPose === pose) {
          hoverPose = null;
          applyPose();
        }
      });

      chip.addEventListener("focus", () => {
        window.clearTimeout(lockTimer);
        lockPose = null;
        hoverPose = pose;
        applyPose();
      });

      chip.addEventListener("blur", () => {
        if (hoverPose === pose) {
          hoverPose = null;
          applyPose();
        }
      });

      chip.addEventListener("click", () => {
        const touchLike = window.matchMedia("(hover: none)").matches;
        if (touchLike) {
          hoverPose = null;
          lockPoseFor(pose, 2800);
        } else if (lockPose !== pose) {
          lockPoseFor(pose, 2500);
        }
      });
    });

    // Clicking the stage (not a button or link) makes her wave.
    stage.addEventListener("click", (event) => {
      if (event.target.closest("a, button")) return;
      lockPoseFor("wave", 2600);
    });

    // Gaze follows the cursor anywhere in the hero, mapped to a 5 x 3 grid.
    hero.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;

        const rect = hero.getBoundingClientRect();
        const ratioX = clamp((event.clientX - rect.left) / rect.width, 0, 0.9999);
        const ratioY = clamp((event.clientY - rect.top) / rect.height, 0, 0.9999);
        const col = Math.floor(ratioX * 5);
        const row = Math.floor(ratioY * 3);
        const cell = row * 5 + col;

        if (cell !== currentCell) {
          currentCell = cell;
          if (!hoverPose && !lockPose) updateBubble(CELL_MESSAGES[cell]);
        }

        if (reduceMotion) return;

        gazeTarget.x = (col - 2) / 2;
        gazeTarget.y = row - 1;
        tiltTarget.x = gazeTarget.x;
        tiltTarget.y = gazeTarget.y;
        ensureTick();
      },
      { passive: true }
    );

    hero.addEventListener("pointerleave", () => {
      if (currentCell !== 7) {
        currentCell = 7;
        if (!hoverPose && !lockPose) updateBubble(CELL_MESSAGES[7]);
      }
      if (reduceMotion) return;
      gazeTarget.x = 0;
      gazeTarget.y = 0;
      tiltTarget.x = 0;
      tiltTarget.y = 0;
      ensureTick();
    });

    // Hero parallax + character lean follow page scroll through the spring.
    updateHeroScroll = () => {
      const progress = clamp((window.scrollY || 0) / Math.max(hero.offsetHeight, 1), 0, 1);
      scrollTarget.x = reduceMotion ? 0 : progress * 26;
      if (!reduceMotion) ensureTick();
    };

    // If the visitor changes their motion preference mid-session.
    const onMotionPreferenceChange = (event) => {
      reduceMotion = event.matches;
      if (reduceMotion) resetHeroMotion();
      else ensureTick();
    };
    if (motionQuery.addEventListener) motionQuery.addEventListener("change", onMotionPreferenceChange);
    else if (motionQuery.addListener) motionQuery.addListener(onMotionPreferenceChange);
  }

  /* ------------------------------------------------------------------------
     Header state, scroll progress, active nav link, hero parallax trigger
     ------------------------------------------------------------------------ */

  const header = $("#siteHeader");
  const scrollBar = $("#scrollBar");
  const sectionIds = ["about", "skills", "projects", "certifications", "contact"];
  const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
  const navLinks = $$(".nav a[href^='#']");

  let scrollTicking = false;

  const updateScrollUi = () => {
    scrollTicking = false;

    const y = window.scrollY || window.pageYOffset || 0;
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);

    if (header) header.classList.toggle("is-scrolled", y > 24);
    if (scrollBar) scrollBar.style.transform = `scaleX(${clamp(y / maxScroll, 0, 1).toFixed(4)})`;

    // Scroll spy: the section nearest to a third of the way down the viewport.
    const probe = y + window.innerHeight * 0.34;
    let currentId = sections.length && probe >= sections[0].offsetTop ? sections[0].id : "";
    sections.forEach((section) => {
      if (probe >= section.offsetTop) currentId = section.id;
    });
    if (y + window.innerHeight >= doc.scrollHeight - 4) currentId = "contact";

    navLinks.forEach((link) => {
      const active = link.getAttribute("href") === `#${currentId}`;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });

    updateHeroScroll();
  };

  const requestScrollUpdate = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateScrollUi);
  };

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });
  updateScrollUi();

  /* ------------------------------------------------------------------------
     Project cards: pointer tilt + spotlight
     ------------------------------------------------------------------------ */

  const projectCards = $$(".project-card");

  projectCards.forEach((card) => {
    const resetTilt = () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--mx", "50%");
      card.style.setProperty("--my", "50%");
    };

    card.addEventListener(
      "pointermove",
      (event) => {
        if (reduceMotion || event.pointerType === "touch") return;
        const rect = card.getBoundingClientRect();
        const px = clamp((event.clientX - rect.left) / rect.width, 0, 1);
        const py = clamp((event.clientY - rect.top) / rect.height, 0, 1);
        card.style.setProperty("--rx", `${((0.5 - py) * 4).toFixed(2)}deg`);
        card.style.setProperty("--ry", `${((px - 0.5) * 4.6).toFixed(2)}deg`);
        card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      },
      { passive: true }
    );

    card.addEventListener("pointerleave", resetTilt);
    card.addEventListener("pointercancel", resetTilt);
  });

  /* ------------------------------------------------------------------------
     Copy email
     ------------------------------------------------------------------------ */

  const copyButton = $("#copyEmail");
  const copyLabel = copyButton ? $(".copy-label", copyButton) : null;
  const copyStatus = $("#copyStatus");
  let copyResetTimer = 0;

  const writeClipboard = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        // Fall through to the legacy path below.
      }
    }
    try {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.top = "-1000px";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      const copied = document.execCommand("copy");
      helper.remove();
      return copied;
    } catch (error) {
      return false;
    }
  };

  if (copyButton && copyLabel) {
    copyButton.addEventListener("click", async () => {
      const email = copyButton.dataset.email || "sharmaaddiksha@gmail.com";
      const copied = await writeClipboard(email);

      window.clearTimeout(copyResetTimer);

      if (copied) {
        copyButton.classList.add("is-copied");
        copyLabel.textContent = "Copied!";
        if (copyStatus) copyStatus.textContent = "Email address copied to clipboard.";
      } else {
        copyLabel.textContent = "Copy failed";
        if (copyStatus) copyStatus.textContent = `Could not copy automatically. The email address is ${email}.`;
      }

      copyResetTimer = window.setTimeout(() => {
        copyButton.classList.remove("is-copied");
        copyLabel.textContent = "Copy email";
        if (copyStatus) copyStatus.textContent = "";
      }, 2600);
    });
  }

  /* ------------------------------------------------------------------------
     Footer year
     ------------------------------------------------------------------------ */

  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
