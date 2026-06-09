(function () {
  'use strict';
  // ===== NEW FEATURE START: CINEMATIC MATCHES UPGRADE =====

  const ENABLE_CINEMATIC_MATCHES = true;
  if (!ENABLE_CINEMATIC_MATCHES) return;

  let _active = false;
  let _heroAssigned = false;
  let _observer = null;
  const _injected = [];

  window.__destroyCinematicMatches = function () {
    if (!_active) return;
    document.body.classList.remove('cm-active');
    if (_observer) { _observer.disconnect(); _observer = null; }
    _injected.forEach(function (el) {
      if (el.parentNode) el.parentNode.removeChild(el);
    });
    _injected.length = 0;
    document.querySelectorAll('.match-card.cm-hero').forEach(function (c) {
      c.classList.remove('cm-hero');
    });
    document.querySelectorAll('.match-card[data-cm-enhanced]').forEach(function (c) {
      c.removeAttribute('data-cm-enhanced');
    });
    _heroAssigned = false;
    _active = false;
  };

  // ===== PLATFORM FIX START: hero reset for re-renders =====
  // When the matches page re-renders after a filter change, the FIRST card
  // in the new batch should become the hero again. Without this, _heroAssigned
  // stays true from the initial render and no card gets the hero treatment.
  // Stale `_injected` entries (whose nodes were removed via container.innerHTML='')
  // are dropped so __destroyCinematicMatches won't try to detach orphan nodes.
  window.__resetCinematicMatchesHero = function () {
    _heroAssigned = false;
    for (let i = _injected.length - 1; i >= 0; i--) {
      if (!_injected[i] || !_injected[i].isConnected) _injected.splice(i, 1);
    }
  };
  // ===== PLATFORM FIX END =====

  // ── Helpers ────────────────────────────────────────────────────

  function textOf(el) {
    if (!el) return '';
    const c = el.cloneNode(true);
    c.querySelectorAll('i, svg').forEach(function (x) { x.remove(); });
    return c.textContent.replace(/\s+/g, ' ').trim();
  }

  function parseTeams(card) {
    const el = card.querySelector('.teams');
    if (!el) return { a: '', b: '' };
    const text = el.textContent.trim();
    const idx = text.indexOf(' — '); // em dash with spaces
    if (idx >= 0) return { a: text.slice(0, idx).trim(), b: text.slice(idx + 3).trim() };
    // fallback: plain dash
    const idx2 = text.indexOf(' - ');
    if (idx2 >= 0) return { a: text.slice(0, idx2).trim(), b: text.slice(idx2 + 3).trim() };
    return { a: text, b: '' };
  }

  function parseStatus(card) {
    const labels = card.querySelector('.top-labels');
    if (!labels) return 'upcoming';
    if (labels.querySelector('.label.finished')) return 'finished';
    if (labels.querySelector('.label.live'))     return 'live';
    return 'upcoming';
  }

  function parseTournament(card) {
    const el = card.querySelector('.tournament');
    return el ? el.textContent.trim() : '';
  }

  function parseScore(card) {
    const box = card.querySelector('.score-box');
    if (!box) return null;
    const m = box.textContent.match(/(\d+:\d+)/);
    return m ? m[1] : null;
  }

  function parseResultType(card) {
    const box = card.querySelector('.score-box');
    if (!box) return '';
    const t = box.textContent;
    if (t.includes('Перемога')) return 'win';   // Перемога
    if (t.includes('Поразка'))       return 'loss';  // Поразка
    if (t.includes('Нічия'))                   return 'draw';  // Нічия
    return '';
  }

  function parseIsHome(card) {
    const labels = card.querySelector('.top-labels');
    return !labels || !!labels.querySelector('.label.home');
  }

  function parseDateText(card) {
    const el = card.querySelector('.date-time');
    if (!el) return '';
    const raw = textOf(el);
    // "21.03.2025 20:00" → "21.03.2025 · 20:00"
    return raw.replace(/(\d{2}\.\d{2}\.\d{4})\s+(\d{1,2}:\d{2})/, '$1 · $2');
  }

  function parseLocation(card) {
    return textOf(card.querySelector('.location'));
  }

  function buildButtonsHtml(card) {
    const btns = card.querySelectorAll('.buttons .btn');
    return Array.from(btns).map(function (btn) {
      const cls = btn.classList.contains('btn-primary')
        ? 'cm-action cm-action--primary'
        : 'cm-action cm-action--outline';
      return '<button class="' + cls + '">' + btn.textContent.trim() + '</button>';
    }).join('');
  }

  // ── Build cinematic panel ──────────────────────────────────────

  function buildPanel(card, isHero) {
    const teams    = parseTeams(card);
    const status   = parseStatus(card);
    const tourn    = parseTournament(card) || 'Матч';
    const score    = parseScore(card);
    const result   = parseResultType(card);
    const isHome   = parseIsHome(card);
    const dateStr  = parseDateText(card);
    const locStr   = parseLocation(card);
    const btnsHtml = buildButtonsHtml(card);

    const leftRole  = isHome ? 'ДОМАШНЯ'  : 'ГОСТЬОВА'; // ДОМАШНЯ / ГОСТЬОВА
    const rightRole = isHome ? 'ГОСТЬОВА' : 'ДОМАШНЯ';

    const badgeLabel = status === 'upcoming' ? 'МАЙБУТНІЙ'  // МАЙБУТНІЙ
                     : status === 'live'     ? '● LIVE'
                     : 'ЗАВЕРШЕНО';  // ЗАВЕРШЕНО

    let scoreHtml;
    if (score) {
      const cls = result === 'win'  ? 'cm-score-display cm-score--win'
                : result === 'loss' ? 'cm-score-display cm-score--loss'
                : 'cm-score-display';
      scoreHtml = '<div class="' + cls + '">' + score + '</div>';
    } else {
      scoreHtml = '<div class="cm-score-display cm-score--vs">VS</div>';
    }

    const heroClass = isHero ? ' cm-hero-inner' : '';

    const inner = document.createElement('div');
    inner.className = 'cm-match-inner' + heroClass;

    inner.innerHTML =
      (isHero ? '<div class="cm-pulse-line"></div>' : '') +
      '<div class="cm-atmo"></div>' +

      '<div class="cm-top">' +
        '<span class="cm-tournament">' + tourn + '</span>' +
        '<span class="cm-badge cm-badge--' + status + '">' + badgeLabel + '</span>' +
      '</div>' +

      '<div class="cm-duel">' +
        '<div class="cm-side cm-side--left">' +
          '<div class="cm-club">' + (teams.a || '—') + '</div>' +
          '<div class="cm-venue-role">' + leftRole + '</div>' +
        '</div>' +
        '<div class="cm-focal">' +
          scoreHtml +
          (dateStr ? '<div class="cm-kick-off">' + dateStr + '</div>' : '') +
        '</div>' +
        '<div class="cm-side cm-side--right">' +
          '<div class="cm-club">' + (teams.b || '—') + '</div>' +
          '<div class="cm-venue-role">' + rightRole + '</div>' +
        '</div>' +
      '</div>' +

      // ===== MATCH UX REWORK START =====
      // Footer row is rendered only when there is real content to show
      // (no buttons left after the "Детальніше" removal → row collapses
      // entirely when also no stadium, instead of leaving an orphan
      // border-top separator).
      ((locStr || btnsHtml)
        ? ('<div class="cm-row-meta">' +
             (locStr
               ? '<span class="cm-venue"><i class="fa-solid fa-location-dot"></i> ' + locStr + '</span>'
               : '<span></span>') +
             (btnsHtml ? '<div class="cm-actions">' + btnsHtml + '</div>' : '') +
           '</div>')
        : '');
      // ===== MATCH UX REWORK END =====

    if (isHero) card.classList.add('cm-hero');

    card.appendChild(inner);
    _injected.push(inner);
  }

  // Idempotent per-card enhancer — safe to call repeatedly on the same node
  function enhanceCard(card) {
    if (!card || card.dataset.cmEnhanced === '1') return;
    const isHero = !_heroAssigned;
    buildPanel(card, isHero);
    card.dataset.cmEnhanced = '1';
    if (isHero) _heroAssigned = true;
    if (typeof gsap !== 'undefined') {
      gsap.from(card, { opacity: 0, y: 24, duration: .65, ease: 'power3.out' });
    }
  }

  // ── Init ───────────────────────────────────────────────────────

  function init() {
    const container = document.getElementById('matchesContainer');
    if (!container) return;

    document.body.classList.add('cm-active');
    _active = true;

    container.querySelectorAll('.match-card').forEach(enhanceCard);

    _observer = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1 && n.classList && n.classList.contains('match-card')) {
            enhanceCard(n);
          }
        });
      });
    });
    _observer.observe(container, { childList: true });

    if (typeof gsap === 'undefined') return;
    gsap.registerPlugin(ScrollTrigger);

    // Stagger reveal: all panels
    gsap.from('.cm-match-inner', {
      opacity: 0,
      y: 26,
      stagger: .13,
      duration: .88,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: '.matches-section',
        start: 'top 82%',
        toggleActions: 'play none none none',
      },
    });

    // Hero score: scale entrance
    var heroScore = document.querySelector('.cm-hero-inner .cm-score-display');
    if (heroScore) {
      gsap.from(heroScore, {
        scale: .82,
        opacity: 0,
        duration: 1.1,
        ease: 'power2.out',
        delay: .28,
        scrollTrigger: {
          trigger: '.match-card.cm-hero',
          start: 'top 85%',
          toggleActions: 'play none none none',
        },
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ===== NEW FEATURE END: CINEMATIC MATCHES UPGRADE =====
})();
