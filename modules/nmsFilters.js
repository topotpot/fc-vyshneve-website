(function () {
  'use strict';
  // ===== NEW FEATURE START: NEWS & MATCH SORTING SYSTEM =====

  const ENABLE_NEWS_MATCH_SORTING = true;
  if (!ENABLE_NEWS_MATCH_SORTING) return;

  let _active = false;
  let _observer = null;
  const _injected = [];
  const _events = [];
  const _state = { filter: 'all', cards: [], ctx: null, emptyEl: null, bar: null };

  function track(el) { _injected.push(el); return el; }
  function on(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    _events.push({ target: target, type: type, fn: fn, opts: opts });
  }

  window.__destroyNewsMatchSorting = function () {
    if (!_active) return;
    document.body.classList.remove('nms-active');
    if (_observer) { _observer.disconnect(); _observer = null; }
    _injected.forEach(function (el) {
      if (el.parentNode) el.parentNode.removeChild(el);
    });
    _injected.length = 0;
    _events.forEach(function (e) { e.target.removeEventListener(e.type, e.fn, e.opts); });
    _events.length = 0;
    document.querySelectorAll('.nms-hidden').forEach(function (el) {
      el.classList.remove('nms-hidden');
      if (el.style) { el.style.removeProperty('opacity'); el.style.removeProperty('transform'); }
    });
    _state.cards = []; _state.ctx = null; _state.emptyEl = null; _state.bar = null;
    _active = false;
  };

  /* ── Helpers ──────────────────────────────────────────────── */

  function parseDate(text) {
    if (!text) return null;
    const m = String(text).match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
    if (!m) return null;
    return new Date(+m[3], +m[2] - 1, +m[1]);
  }

  function withinRange(date, filter, now) {
    if (filter === 'all') return true;
    if (!date) return false;
    const diff = Math.floor((now - date) / 86400000);
    if (filter === 'week')  return diff >= 0 && diff <= 7;
    if (filter === 'month') return diff >= 0 && diff <= 30;
    return true;
  }

  /* ── Context detection ────────────────────────────────────── */

  function detectContext() {
    if (document.getElementById('matchesContainer')) {
      return {
        type: 'matches',
        cardSelector: '#matchesContainer .match-card',
        getDateText: function (card) {
          const el = card.querySelector('.date-time');
          return el ? el.textContent : '';
        },
        insertAnchor: function () {
          return document.querySelector('.matches-section');
        },
        emptyAnchor: function () {
          return document.querySelector('.matches-section');
        },
        emptyText: 'Немає матчів за обраний період',
        watchAdditions: false,
      };
    }
    if (document.getElementById('newsGrid')) {
      return {
        type: 'news',
        cardSelector: '#newsGrid .news-card',
        getDateText: function (card) {
          const el = card.querySelector('.date');
          return el ? el.textContent : '';
        },
        insertAnchor: function () {
          return document.querySelector('.all-news .news-grid');
        },
        emptyAnchor: function () {
          return document.querySelector('.load-more-container');
        },
        emptyText: 'Немає новин за обраний період',
        watchAdditions: true,
      };
    }
    return null;
  }

  /* ── DOM building ─────────────────────────────────────────── */

  function buildFilterBar() {
    const bar = document.createElement('div');
    bar.className = 'nms-filters';
    bar.innerHTML =
      '<span class="nms-filters-label">Період</span>' +
      '<button type="button" class="nms-pill" data-nms-filter="week">Цей тиждень</button>' +
      '<button type="button" class="nms-pill" data-nms-filter="month">Цей місяць</button>' +
      '<button type="button" class="nms-pill is-active" data-nms-filter="all">Всі</button>';
    return bar;
  }

  function buildEmptyState(text) {
    const el = document.createElement('div');
    el.className = 'nms-empty';
    el.innerHTML =
      '<div class="nms-empty-icon"><i class="fa-regular fa-calendar-xmark"></i></div>' +
      '<div class="nms-empty-title">Нічого не знайдено</div>' +
      '<div class="nms-empty-text">' + text + '</div>';
    return el;
  }

  /* ── Indexing ─────────────────────────────────────────────── */

  function indexCards() {
    const cards = document.querySelectorAll(_state.ctx.cardSelector);
    _state.cards = Array.from(cards).map(function (el) {
      return { el: el, date: parseDate(_state.ctx.getDateText(el)) };
    });
  }

  /* ── Filter application with smooth transition ────────────── */

  function applyFilter(filter) {
    _state.filter = filter;
    const now = new Date();
    const useGsap = typeof gsap !== 'undefined';

    const decisions = _state.cards.map(function (entry) {
      return { entry: entry, visible: withinRange(entry.date, filter, now) };
    });
    const visibleCount = decisions.filter(function (d) { return d.visible; }).length;

    function commit() {
      decisions.forEach(function (d) {
        if (d.visible) d.entry.el.classList.remove('nms-hidden');
        else            d.entry.el.classList.add('nms-hidden');
      });

      if (_state.emptyEl) {
        if (visibleCount === 0) _state.emptyEl.classList.add('is-visible');
        else                    _state.emptyEl.classList.remove('is-visible');
      }

      if (useGsap && visibleCount > 0) {
        const visibleEls = decisions.filter(function (d) { return d.visible; })
                                    .map(function (d) { return d.entry.el; });
        gsap.fromTo(visibleEls,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, stagger: .055, duration: .48, ease: 'power3.out', clearProps: 'transform' }
        );
      } else if (useGsap && visibleCount === 0 && _state.emptyEl) {
        gsap.fromTo(_state.emptyEl,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: .4, ease: 'power2.out' }
        );
      }
    }

    if (useGsap && _state.cards.length) {
      const allEls = _state.cards.map(function (e) { return e.entry ? e.entry.el : e.el; });
      gsap.to(allEls, {
        opacity: 0,
        duration: .22,
        ease: 'power2.in',
        onComplete: commit,
      });
    } else {
      commit();
    }
  }

  /* ── Init ─────────────────────────────────────────────────── */

  function init() {
    const ctx = detectContext();
    if (!ctx) return;

    document.body.classList.add('nms-active');
    _active = true;
    _state.ctx = ctx;

    // Build filter bar
    const bar = buildFilterBar();
    track(bar);
    _state.bar = bar;

    const anchor = ctx.insertAnchor();
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(bar, anchor);
    }

    // Build empty state
    const emptyEl = buildEmptyState(ctx.emptyText);
    track(emptyEl);
    _state.emptyEl = emptyEl;

    const emptyAnchor = ctx.emptyAnchor();
    if (emptyAnchor && emptyAnchor.parentNode) {
      emptyAnchor.parentNode.insertBefore(emptyEl, emptyAnchor);
    }

    // Index initial cards
    indexCards();

    // Observe future card additions (news "Load more")
    if (ctx.watchAdditions) {
      const grid = document.getElementById('newsGrid');
      if (grid) {
        _observer = new MutationObserver(function (muts) {
          let added = false;
          muts.forEach(function (m) {
            m.addedNodes.forEach(function (n) {
              if (n.nodeType === 1 && n.classList && n.classList.contains('news-card')) added = true;
            });
          });
          if (!added) return;
          indexCards();
          // Apply current filter to newly added cards only — class toggle, no fade
          const now = new Date();
          _state.cards.forEach(function (entry) {
            const visible = withinRange(entry.date, _state.filter, now);
            if (visible) entry.el.classList.remove('nms-hidden');
            else         entry.el.classList.add('nms-hidden');
          });
          // Update empty state
          const visibleCount = _state.cards.filter(function (e) {
            return withinRange(e.date, _state.filter, now);
          }).length;
          if (_state.emptyEl) {
            if (visibleCount === 0) _state.emptyEl.classList.add('is-visible');
            else                    _state.emptyEl.classList.remove('is-visible');
          }
        });
        _observer.observe(grid, { childList: true });
      }
    }

    // Wire pill clicks
    bar.querySelectorAll('.nms-pill').forEach(function (pill) {
      on(pill, 'click', function () {
        if (pill.classList.contains('is-active')) return;
        bar.querySelectorAll('.nms-pill').forEach(function (p) { p.classList.remove('is-active'); });
        pill.classList.add('is-active');
        applyFilter(pill.dataset.nmsFilter);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ===== NEW FEATURE END: NEWS & MATCH SORTING SYSTEM =====
})();
