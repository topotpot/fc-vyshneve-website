(function () {
  'use strict';
  // ===== NEW FEATURE START: CINEMATIC TEAM HUB =====

  const ENABLE_CINEMATIC_TEAM_HUB = true;
  if (!ENABLE_CINEMATIC_TEAM_HUB) return;

  let _active = false;
  let _observer = null;

  window.__destroyCinematicTeamHub = function () {
    if (!_active) return;
    document.body.classList.remove('cth-active');
    if (_observer) { _observer.disconnect(); _observer = null; }
    document.querySelectorAll('.team-card[data-cth-enhanced]').forEach(function (c) {
      c.removeAttribute('data-cth-enhanced');
    });
    _active = false;
  };

  function enhanceCard(card) {
    if (!card || card.dataset.cthEnhanced === '1') return;
    card.dataset.cthEnhanced = '1';
    if (typeof gsap !== 'undefined') {
      gsap.from(card, { opacity: 0, y: 36, duration: .75, ease: 'power3.out' });
    }
  }

  function init() {
    const root = document.querySelector('.section.light');
    if (!root) return;

    document.body.classList.add('cth-active');
    _active = true;

    root.querySelectorAll('.team-card').forEach(enhanceCard);

    _observer = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          if (n.classList && n.classList.contains('team-card-link')) {
            const inner = n.querySelector('.team-card');
            if (inner) enhanceCard(inner);
          } else if (n.classList && n.classList.contains('team-card')) {
            enhanceCard(n);
          }
        });
      });
    });
    _observer.observe(root, { childList: true, subtree: true });

    if (typeof gsap !== 'undefined') gsap.registerPlugin(ScrollTrigger);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ===== NEW FEATURE END: CINEMATIC TEAM HUB =====
})();
