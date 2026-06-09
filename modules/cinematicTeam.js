(function () {
  'use strict';
  // ===== NEW FEATURE START: CINEMATIC TEAM ROSTER =====

  const ENABLE_CINEMATIC_TEAM = true;
  if (!ENABLE_CINEMATIC_TEAM) return;

  let _active = false;
  let _rosterObserver = null;
  let _gridObservers = [];

  window.__destroyCinematicTeam = function () {
    if (!_active) return;
    document.body.classList.remove('ct-active');
    if (_rosterObserver) { _rosterObserver.disconnect(); _rosterObserver = null; }
    _gridObservers.forEach(function (o) { try { o.disconnect(); } catch (e) {} });
    _gridObservers = [];
    // ===== FIX START: detach tap listeners + clear state on destroy =====
    document.querySelectorAll('.player-card[data-ct-enhanced]').forEach(function (c) {
      c.removeEventListener('click', handleTap);
      c.classList.remove('is-tapped');
      c.removeAttribute('data-ct-enhanced');
    });
    // ===== FIX END =====
    _active = false;
  };

  // Detect once: do we have hover? (desktops yes, touch devices no).
  // Cached so we don't matchMedia on every tap.
  // ===== FIX START: mobile player tap-to-flip =====
  const HOVER_MEDIA = typeof window.matchMedia === 'function'
    ? window.matchMedia('(hover: none) and (pointer: coarse)')
    : { matches: false };

  // ===== PLATFORM FIX START: mobile tap state — toggle reliably =====
  // One delegated click handler per card. Toggles .is-tapped so CSS shows
  // the back side. Desktop (hover-capable) keeps using :hover — no JS path.
  //
  // PRIOR BUG: `if (e.detail === 0) return` was meant to filter keyboard
  // navigation but also blocked real iOS taps on <div> elements that
  // dispatch synthetic clicks with detail=0. The second tap never reached
  // the toggle → card looked "stuck open".
  function handleTap(e) {
    if (!HOVER_MEDIA.matches) return;        // desktop: ignore taps, :hover handles it
    e.currentTarget.classList.toggle('is-tapped');
  }
  // ===== PLATFORM FIX END =====
  // ===== FIX END =====

  // Idempotent per-card setup: kill flip, run reveal animation
  function enhanceCard(card) {
    if (!card || card.dataset.ctEnhanced === '1') return;
    card.onclick = null;
    card.removeAttribute('title');
    // ===== FIX START: mobile player tap-to-flip =====
    card.addEventListener('click', handleTap);
    // ===== FIX END =====
    card.dataset.ctEnhanced = '1';
    if (typeof gsap !== 'undefined') {
      gsap.from(card, {
        opacity: 0, y: 28, duration: .65, ease: 'power3.out', clearProps: 'filter',
      });
    }
  }

  function watchGrid(grid) {
    if (grid.dataset.ctObserved === '1') return;
    grid.dataset.ctObserved = '1';
    grid.querySelectorAll('.player-card').forEach(enhanceCard);
    const obs = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1 && n.classList && n.classList.contains('player-card')) {
            enhanceCard(n);
          }
        });
      });
    });
    obs.observe(grid, { childList: true });
    _gridObservers.push(obs);
  }

  function enhanceLabel(label) {
    if (typeof gsap === 'undefined') return;
    gsap.from(label, {
      opacity: 0, x: -22, duration: .6, ease: 'power2.out',
    });
  }

  function init() {
    if (!document.querySelector('.team-banner')) return;

    document.body.classList.add('ct-active');
    _active = true;

    // Existing static content: enhance now
    document.querySelectorAll('.players-grid').forEach(watchGrid);

    // Dynamic content: watch the roster root for new grids / labels
    const rosterRoot = document.querySelector('#teamRoster') || document.body;
    _rosterObserver = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          if (n.classList && n.classList.contains('players-grid')) watchGrid(n);
          if (n.classList && n.classList.contains('position-label')) enhanceLabel(n);
          // Nested case: a wrapper appended that contains grids/labels
          if (n.querySelectorAll) {
            n.querySelectorAll('.players-grid').forEach(watchGrid);
            n.querySelectorAll('.position-label').forEach(enhanceLabel);
          }
        });
      });
    });
    _rosterObserver.observe(rosterRoot, { childList: true, subtree: true });

    if (typeof gsap === 'undefined') return;
    gsap.registerPlugin(ScrollTrigger);

    // Banner parallax
    const bannerImg = document.querySelector('.team-banner-img');
    if (bannerImg) {
      gsap.to(bannerImg, {
        y: 90, ease: 'none',
        scrollTrigger: { trigger: '.team-banner', start: 'top top', end: 'bottom top', scrub: 1.5 },
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ===== NEW FEATURE END: CINEMATIC TEAM ROSTER =====
})();
