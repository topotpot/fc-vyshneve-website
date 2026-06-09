/* ================================================================
   modules/cinematicHeader.js — FC Vyshneve
   Cinematic Header Enhancement Module

   FEATURE TOGGLE:
     const ENABLE_CINEMATIC_HEADER = true;

   When false  → immediate return. Zero DOM changes, zero CSS
                 side effects, zero event listeners. Exactly the
                 original header with no residual state.
   When true   → full cinematic enhancement with complete rollback
                 registry. Call window.__destroyCinematicHeader()
                 to undo everything at runtime.
   ================================================================ */

(function () {
  'use strict';

  // ===== NEW FEATURE START: CINEMATIC HEADER =====

  const ENABLE_CINEMATIC_HEADER = true;

  /* ── Early exit — zero side effects when disabled ─────────── */
  if (!ENABLE_CINEMATIC_HEADER) return;

  /* ── Rollback registry ─────────────────────────────────────── */
  const _dom      = [];  // { el, parent } — injected DOM nodes
  const _events   = [];  // { target, type, fn, opts } — listeners
  const _anims    = [];  // GSAP tween / ScrollTrigger instances
  let   _rafId    = null;
  let   _scrollFn = null;

  function _trackEl(el, parent)         { _dom.push({ el, parent }); return el; }
  function _trackEv(t, type, fn, opts)  { t.addEventListener(type, fn, opts); _events.push({ t, type, fn, opts }); }
  function _trackAnim(a)                { _anims.push(a); }

  /* Public rollback — restores zero-state */
  window.__destroyCinematicHeader = function () {
    /* Remove injected DOM */
    _dom.forEach(({ el, parent }) => { try { parent.removeChild(el); } catch (e) {} });
    /* Remove listeners */
    _events.forEach(({ t, type, fn, opts }) => t.removeEventListener(type, fn, opts));
    /* Kill GSAP animations / ScrollTriggers */
    _anims.forEach(a => { try { a.kill(); } catch (e) {} });
    /* Cancel any pending RAF */
    if (_rafId) { cancelAnimationFrame(_rafId); _rafId = null; }
    /* Remove body scope class */
    document.body.classList.remove('ch-active');
  };

  /* ── Current page slug (for active-link detection) ─────────── */
  const _slug = (window.location.pathname.split('/').pop() || 'index.html').replace(/\?.*$/, '');

  /* ── Nav link map ──────────────────────────────────────────── */
  const NAV = [
    { href: 'index.html',   label: 'Головна'  },
    { href: 'about.html',   label: 'Про нас'  },
    { href: 'teams.html',   label: 'Команди'  },
    { href: 'matches.html', label: 'Матчі'    },
    { href: 'news.html',    label: 'Новини'   },
  ];

  /* ================================================================
     INIT — runs once on DOMContentLoaded (or immediately if late)
     ================================================================ */
  function init() {
    const headerEl  = document.getElementById('mainHeader');
    const burgerEl  = document.getElementById('burger');
    const menuEl    = document.getElementById('menu');

    if (!headerEl || !burgerEl || !menuEl) return;

    const logoBlock = headerEl.querySelector('.logo-block');
    const logoImg   = headerEl.querySelector('.club-logo');
    const burgerCont = headerEl.querySelector('.burger-container');

    if (!logoBlock || !burgerCont) return;

    /* 1 ─ Body scope class (activates all scoped CSS rules) */
    document.body.classList.add('ch-active');

    /* 2 ─ Atmospheric noise layer */
    const noiseEl = _el('div', { className: 'ch-noise' }, { 'aria-hidden': 'true' });
    headerEl.appendChild(noiseEl);
    _trackEl(noiseEl, headerEl);

    /* 3 ─ Light sweep layer (GSAP will animate this) */
    const sweepEl = _el('div', { className: 'ch-sweep' }, { 'aria-hidden': 'true' });
    headerEl.appendChild(sweepEl);
    _trackEl(sweepEl, headerEl);

    /* 4 ─ Club subtitle under logo text */
    const subtitleEl = _el('span', { className: 'ch-subtitle', textContent: 'Сила та Честь' }, { 'aria-hidden': 'true' });
    logoBlock.appendChild(subtitleEl);
    _trackEl(subtitleEl, logoBlock);

    /* 5 ─ Desktop CTA button (CSS controls visibility) */
    const ctaEl = _el('a', {
      className: 'ch-cta-btn',
      href: 'matches.html',
      textContent: 'Матчі сезону',
    }, { 'aria-label': 'Перейти до матчів' });
    burgerCont.appendChild(ctaEl);
    _trackEl(ctaEl, burgerCont);

    /* 6 ─ Cinematic glass burger (mobile) */
    const chBurger = _el('button', {
      className: 'ch-burger',
      type: 'button',
      innerHTML: '<span></span><span></span><span></span>',
    }, {
      'aria-label':    'Відкрити меню',
      'aria-expanded': 'false',
      'aria-controls': 'ch-mobile-overlay',
    });
    burgerCont.appendChild(chBurger);
    _trackEl(chBurger, burgerCont);

    /* 7 ─ Magnetic CTA hover (desktop only, RAF-throttled) */
    _initMagnetic(ctaEl);

    /* 8 ─ Fullscreen mobile menu */
    _initMobileMenu(chBurger);

    /* 9 ─ Scroll-driven header compression (--ch-p, RAF-throttled) */
    _initScrollCompression(headerEl);

    /* 10 ─ GSAP animations (logo glow + sweep) after GSAP loads */
    _whenGSAP(function () {
      _initLogoGlow(logoImg);
      _initSweepLoop(sweepEl);
    });
  }

  /* ================================================================
     HELPERS
     ================================================================ */

  /* Create element with props + attributes */
  function _el(tag, props, attrs) {
    const el = document.createElement(tag);
    Object.keys(props || {}).forEach(k => {
      if (k === 'className') el.className = props[k];
      else if (k === 'innerHTML') el.innerHTML = props[k];
      else el[k] = props[k];
    });
    Object.keys(attrs || {}).forEach(k => el.setAttribute(k, attrs[k]));
    return el;
  }

  /* ── Magnetic CTA ──────────────────────────────────────────── */
  function _initMagnetic(btn) {
    const PULL = 0.26;
    let tx = 0, ty = 0;

    function onMove(e) {
      const r  = btn.getBoundingClientRect();
      tx = (e.clientX - (r.left + r.width  / 2)) * PULL;
      ty = (e.clientY - (r.top  + r.height / 2)) * PULL;
      if (!_rafId) _rafId = requestAnimationFrame(_applyMagnetic);
    }
    function _applyMagnetic() {
      _rafId = null;
      btn.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px)';
    }
    function onLeave() {
      if (_rafId) { cancelAnimationFrame(_rafId); _rafId = null; }
      btn.style.transform = '';
      tx = 0; ty = 0;
    }

    _trackEv(btn, 'mousemove', onMove);
    _trackEv(btn, 'mouseleave', onLeave);
  }

  /* ── Mobile fullscreen menu ────────────────────────────────── */
  function _initMobileMenu(chBurger) {
    let isOpen = false;

    /* Build overlay */
    const linksHTML = NAV.map(function (item) {
      const cur = item.href === _slug || (_slug === '' && item.href === 'index.html');
      const cls = cur ? ' class="ch-nav-current"' : '';
      const aria = cur ? ' aria-current="page"' : '';
      return '<li><a href="' + item.href + '"' + cls + aria + '>' + item.label + '</a></li>';
    }).join('');

    const overlay = _el('div', {
      id:        'ch-mobile-overlay',
      className: 'ch-mobile-overlay',
      innerHTML: `
        <div class="ch-mobile-inner">
          <nav class="ch-mobile-nav" aria-label="Мобільна навігація">
            <ul>${linksHTML}</ul>
          </nav>
          <div class="ch-mobile-footer">
            <span class="ch-mobile-club">ФК Вишневе</span>
            <span class="ch-mobile-sub">Сила та Честь</span>
          </div>
        </div>`,
    }, {
      'aria-hidden': 'true',
      'role':        'dialog',
      'aria-modal':  'true',
      'aria-label':  'Навігаційне меню',
    });

    document.body.appendChild(overlay);
    _trackEl(overlay, document.body);

    /* Open */
    function open() {
      isOpen = true;
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
      chBurger.classList.add('open');
      chBurger.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';

      /* Staggered entrance via GSAP if available */
      if (typeof gsap !== 'undefined') {
        const items  = overlay.querySelectorAll('.ch-mobile-nav li');
        const footer = overlay.querySelector('.ch-mobile-footer');
        gsap.fromTo(items,
          { x: -28, opacity: 0, filter: 'blur(10px)' },
          { x: 0,   opacity: 1, filter: 'blur(0px)',
            stagger: .065, duration: .55, ease: 'power3.out', delay: .06 }
        );
        gsap.fromTo(footer,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0,  duration: .42, ease: 'power2.out', delay: .5 }
        );
      }
    }

    /* Close */
    function close() {
      if (!isOpen) return;
      isOpen = false;
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
      chBurger.classList.remove('open');
      chBurger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    /* Burger click — only intercepts on mobile */
    _trackEv(chBurger, 'click', function () {
      if (window.innerWidth >= 992) return;
      isOpen ? close() : open();
    });

    /* Close on nav link click */
    overlay.querySelectorAll('a').forEach(function (link) {
      _trackEv(link, 'click', close);
    });

    /* Close on backdrop click */
    _trackEv(overlay, 'click', function (e) {
      if (e.target === overlay) close();
    });

    /* Escape key */
    _trackEv(document, 'keydown', function (e) {
      if (e.key === 'Escape' && isOpen) close();
    });
  }

  /* ── Scroll compression (--ch-p, RAF-throttled) ────────────── */
  function _initScrollCompression(headerEl) {
    const MAX_PX = 180;
    let pending = false;

    function update() {
      pending = false;
      const p = Math.min(window.scrollY / MAX_PX, 1);
      headerEl.style.setProperty('--ch-p', p.toFixed(4));
    }

    _scrollFn = function () {
      if (!pending) {
        pending = true;
        requestAnimationFrame(update);
      }
    };

    _trackEv(window, 'scroll', _scrollFn, { passive: true });
    update(); /* seed initial value */
  }

  /* ── Logo ambient glow (GSAP) ──────────────────────────────── */
  function _initLogoGlow(logoImg) {
    if (!logoImg) return;
    const anim = gsap.fromTo(logoImg,
      { filter: 'drop-shadow(0 2px 8px rgba(167,31,69,.2))' },
      {
        filter:   'drop-shadow(0 3px 20px rgba(167,31,69,.58))',
        duration: 2.7,
        repeat:   -1,
        yoyo:     true,
        ease:     'power1.inOut',
      }
    );
    _trackAnim(anim);
  }

  /* ── Light sweep loop (GSAP) ───────────────────────────────── */
  function _initSweepLoop(sweepEl) {
    const anim = gsap.fromTo(sweepEl,
      { xPercent: -140 },
      {
        xPercent:    260,
        duration:    3.2,
        ease:        'power2.inOut',
        repeat:      -1,
        repeatDelay: 20,
        delay:       8,
      }
    );
    _trackAnim(anim);
  }

  /* ── GSAP availability ─────────────────────────────────────── */
  function _whenGSAP(cb) {
    if (typeof gsap !== 'undefined') { cb(); return; }
    /* GSAP loads with `defer` — wait for load event */
    window.addEventListener('load', function () {
      if (typeof gsap !== 'undefined') cb();
    }, { once: true });
  }

  /* ── Bootstrap ─────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ===== NEW FEATURE END: CINEMATIC HEADER =====

})();
