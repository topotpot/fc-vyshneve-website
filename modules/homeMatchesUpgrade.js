/* ================================================================
   modules/homeMatchesUpgrade.js — FC Vyshneve
   Homepage Match Cards Upgrade Module

   FEATURE TOGGLE:
     const ENABLE_HOME_MATCHES_UPGRADE = true;

   When false  → immediate return. Zero DOM changes, zero CSS
                 side effects, zero event listeners.
   When true   → adds body.hm-active (activates homeMatches.upgrade.css)
                 and exposes a full rollback via __destroyHomeMatchesUpgrade.

   NOTE: all visual improvements are CSS-driven via the scoped
   body.hm-active selector. No GSAP manipulation — the existing
   scroll entrance animation in the inline script runs unchanged.
   ================================================================ */

(function () {
  'use strict';

  // ===== NEW FEATURE START: HOME MATCH CARDS UPGRADE =====

  const ENABLE_HOME_MATCHES_UPGRADE = true;

  /* ── Early exit — zero side effects ───────────────────────── */
  if (!ENABLE_HOME_MATCHES_UPGRADE) return;

  /* ── State ──────────────────────────────────────────────────── */
  let _active = false;

  /* ── Rollback ───────────────────────────────────────────────── */
  window.__destroyHomeMatchesUpgrade = function () {
    if (_active) document.body.classList.remove('hm-active');
    _active = false;
  };

  /* ── Init ───────────────────────────────────────────────────── */
  function init() {
    /* Only relevant on the homepage */
    if (!document.getElementById('matchesSection')) return;

    document.body.classList.add('hm-active');
    _active = true;
  }

  /* ── Bootstrap ──────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ===== NEW FEATURE END: HOME MATCH CARDS UPGRADE =====

})();
