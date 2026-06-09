(function () {
  'use strict';
  // ===== NEW FEATURE START: ADVANCED NEWS & MATCH FILTER SYSTEM =====

  const ENABLE_ADVANCED_FILTERS = true;
  if (!ENABLE_ADVANCED_FILTERS) return;

  /* ── Localised month abbreviations (UA short caps) ────────── */
  const MONTHS_UA = ['СІЧ','ЛЮТ','БЕР','КВІ','ТРА','ЧЕР','ЛИП','СЕР','ВЕР','ЖОВ','ЛИС','ГРУ'];

  /* ── Rollback registry ────────────────────────────────────── */
  let _active = false;
  let _observer = null;
  const _injected = [];
  const _events = [];
  const _dateRefs = []; // { el, originalHTML }
  const _state = { filter: 'all', cards: [], ctx: null, bar: null, emptyEl: null };

  function track(el) { _injected.push(el); return el; }
  function on(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    _events.push({ target: target, type: type, fn: fn, opts: opts });
  }

  window.__destroyAdvancedFilters = function () {
    if (!_active) return;
    document.body.classList.remove('naf-active');
    document.body.classList.remove('nms-active');
    if (_observer) { _observer.disconnect(); _observer = null; }
    _injected.forEach(function (el) {
      if (el.parentNode) el.parentNode.removeChild(el);
    });
    _injected.length = 0;
    _events.forEach(function (e) { e.target.removeEventListener(e.type, e.fn, e.opts); });
    _events.length = 0;
    _dateRefs.forEach(function (ref) {
      if (ref.el && ref.originalHTML !== undefined) ref.el.innerHTML = ref.originalHTML;
    });
    _dateRefs.length = 0;
    document.querySelectorAll('.naf-hidden').forEach(function (el) {
      el.classList.remove('naf-hidden');
      if (el.style) { el.style.removeProperty('opacity'); el.style.removeProperty('transform'); }
    });
    _state.cards = []; _state.ctx = null; _state.bar = null; _state.emptyEl = null;
    _active = false;
  };

  /* ── Date utilities ───────────────────────────────────────── */

  function parseDate(text) {
    if (!text) return null;
    const m = String(text).match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
    if (!m) return null;
    return new Date(+m[3], +m[2] - 1, +m[1]);
  }

  function parseTime(text) {
    if (!text) return '';
    const m = String(text).match(/(\d{1,2}):(\d{2})/);
    if (!m) return '';
    return (m[1].length === 1 ? '0' + m[1] : m[1]) + ':' + m[2];
  }

  function dayDiff(d, ref) {
    const a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const b = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
    return Math.round((a - b) / 86400000);
  }

  function semanticLabel(date, ref) {
    const d = dayDiff(date, ref);
    if (d === 0)  return { label: 'СЬОГОДНІ',     tone: 'today' };
    if (d === -1) return { label: 'ВЧОРА',        tone: 'recent' };
    if (d === 1)  return { label: 'ЗАВТРА',       tone: 'upcoming' };
    if (d <= -2 && d >= -7) return { label: 'ЦЬОГО ТИЖНЯ',  tone: 'recent' };
    if (d >= 2  && d <= 7)  return { label: 'ЦЕЙ ТИЖДЕНЬ',  tone: 'upcoming' };
    if (d <= -8 && d >= -30) return { label: 'ЦЬОГО МІСЯЦЯ', tone: 'past' };
    if (d >= 8  && d <= 30)  return { label: 'ЦЕЙ МІСЯЦЬ',   tone: 'upcoming' };
    return null;
  }

  function toneForDate(date, ref) {
    const d = dayDiff(date, ref);
    if (d === 0) return 'today';
    const a = Math.abs(d);
    if (a <= 7)  return d >= 0 ? 'upcoming' : 'recent';
    if (a <= 30) return d >= 0 ? 'upcoming' : 'past';
    return 'far';
  }

  function absoluteDate(date) {
    return date.getDate() + ' ' + MONTHS_UA[date.getMonth()] + ' ' + date.getFullYear();
  }

  function buildDateHTML(date, ref, time) {
    if (!date) return '';
    const sem = semanticLabel(date, ref);
    const tone = sem ? sem.tone : toneForDate(date, ref);
    const abs = absoluteDate(date);
    let html = '<span class="naf-date" data-tone="' + tone + '">';
    html += '<span class="naf-date-dot"></span>';
    if (sem) {
      html += '<span class="naf-date-label">' + sem.label + '</span>';
      html += '<span class="naf-date-sep">·</span>';
      html += '<span class="naf-date-abs">' + abs + '</span>';
    } else {
      html += '<span class="naf-date-abs naf-date-abs--primary">' + abs + '</span>';
    }
    if (time) {
      html += '<span class="naf-date-sep">·</span>';
      html += '<span class="naf-date-time">' + time + '</span>';
    }
    html += '</span>';
    return html;
  }

  function reformatDateElement(el, date, time) {
    if (!el || !date) return;
    if (el.dataset.nafReformatted === '1') return;
    _dateRefs.push({ el: el, originalHTML: el.innerHTML });
    el.dataset.nafReformatted = '1';
    el.innerHTML = buildDateHTML(date, new Date(), time);
  }

  /* ── Context detection ────────────────────────────────────── */

  function detectContext() {
    if (document.getElementById('matchesContainer')) {
      return {
        type: 'matches',
        cardSelector: '#matchesContainer .match-card',
        cardClass: 'match-card',
        observeId: 'matchesContainer',
        getDate: function (card) {
          const el = card.querySelector('.date-time');
          return el ? parseDate(el.textContent) : null;
        },
        reformatCardDate: function (card) {
          const focal = card.querySelector('.cm-kick-off');
          const src   = card.querySelector('.date-time');
          if (!focal || !src) return;
          const text = src.textContent;
          const date = parseDate(text);
          const time = parseTime(text);
          reformatDateElement(focal, date, time);
        },
        filterAnchor: function () {
          return document.querySelector('.matches-section');
        },
        emptyAnchor: function () {
          return document.querySelector('.matches-section');
        },
        emptyText: 'Немає матчів за обраний період',
        watchAdditions: true,
      };
    }
    if (document.getElementById('newsGrid')) {
      return {
        type: 'news',
        cardSelector: '#newsGrid .news-card',
        cardClass: 'news-card',
        observeId: 'newsGrid',
        getDate: function (card) {
          const el = card.querySelector('.date');
          return el ? parseDate(el.textContent) : null;
        },
        reformatCardDate: function (card) {
          const dateEl = card.querySelector('.date');
          if (!dateEl) return;
          const date = parseDate(dateEl.textContent);
          reformatDateElement(dateEl, date, '');
        },
        filterAnchor: function () {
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

  function reformatFeaturedDate() {
    const featDate = document.querySelector('.featured-card .date');
    if (!featDate) return;
    const date = parseDate(featDate.textContent);
    if (date) reformatDateElement(featDate, date, '');
  }

  /* ── UI building ──────────────────────────────────────────── */

  function buildFilterBar() {
    const wrap = document.createElement('div');
    wrap.className = 'naf-filters-wrap';
    wrap.innerHTML =
      '<div class="naf-filters" role="tablist">' +
        '<span class="naf-filters-eyebrow">Період</span>' +
        '<div class="naf-pills">' +
          '<button type="button" class="naf-pill" data-naf-filter="today" role="tab">Сьогодні</button>' +
          '<button type="button" class="naf-pill" data-naf-filter="week"  role="tab">Тиждень</button>' +
          '<button type="button" class="naf-pill" data-naf-filter="month" role="tab">Місяць</button>' +
          '<button type="button" class="naf-pill is-active" data-naf-filter="all" role="tab">Всі</button>' +
        '</div>' +
      '</div>';
    return wrap;
  }

  function buildEmptyState(text) {
    const el = document.createElement('div');
    el.className = 'naf-empty';
    el.innerHTML =
      '<div class="naf-empty-icon"><i class="fa-regular fa-calendar-xmark"></i></div>' +
      '<div class="naf-empty-title">Нічого не знайдено</div>' +
      '<div class="naf-empty-text">' + text + '</div>';
    return el;
  }

  /* ── Filtering ────────────────────────────────────────────── */

  function withinRange(date, filter, now) {
    if (filter === 'all') return true;
    if (!date) return false;
    const d = dayDiff(date, now);
    if (filter === 'today') return d === 0;
    if (filter === 'week')  return Math.abs(d) <= 7;
    if (filter === 'month') return Math.abs(d) <= 30;
    return true;
  }

  function indexCards() {
    if (!_state.ctx) return;
    const cards = document.querySelectorAll(_state.ctx.cardSelector);
    _state.cards = Array.from(cards).map(function (el) {
      return { el: el, date: _state.ctx.getDate(el) };
    });
  }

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
        if (d.visible) d.entry.el.classList.remove('naf-hidden');
        else            d.entry.el.classList.add('naf-hidden');
      });

      if (_state.emptyEl) {
        if (visibleCount === 0) _state.emptyEl.classList.add('is-visible');
        else                    _state.emptyEl.classList.remove('is-visible');
      }

      if (useGsap && visibleCount > 0) {
        const visibleEls = decisions
          .filter(function (d) { return d.visible; })
          .map(function (d) { return d.entry.el; });
        gsap.fromTo(visibleEls,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, stagger: .055, duration: .52, ease: 'power3.out', clearProps: 'transform' }
        );
      } else if (useGsap && visibleCount === 0 && _state.emptyEl) {
        gsap.fromTo(_state.emptyEl,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: .42, ease: 'power2.out' }
        );
      }
    }

    if (useGsap && _state.cards.length) {
      const allEls = _state.cards.map(function (e) { return e.el; });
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

    // Tear down basic filter if it ran first (avoids double UI)
    if (typeof window.__destroyNewsMatchSorting === 'function') {
      try { window.__destroyNewsMatchSorting(); } catch (e) {}
    }

    document.body.classList.add('naf-active');
    document.body.classList.add('nms-active'); // legacy alignment-only class kept for resilience
    _active = true;
    _state.ctx = ctx;

    // Reformat card dates to editorial format
    document.querySelectorAll(ctx.cardSelector).forEach(function (card) {
      ctx.reformatCardDate(card);
    });
    // News page also has featured card with its own date
    if (ctx.type === 'news') reformatFeaturedDate();

    // Build filter bar
    const wrap = buildFilterBar();
    track(wrap);
    _state.bar = wrap;

    const fAnchor = ctx.filterAnchor();
    if (fAnchor && fAnchor.parentNode) {
      fAnchor.parentNode.insertBefore(wrap, fAnchor);
    }

    // Build empty state
    const emptyEl = buildEmptyState(ctx.emptyText);
    track(emptyEl);
    _state.emptyEl = emptyEl;

    const eAnchor = ctx.emptyAnchor();
    if (eAnchor && eAnchor.parentNode) {
      eAnchor.parentNode.insertBefore(emptyEl, eAnchor);
    }

    // Index initial cards
    indexCards();

    // Watch for new cards (news "Load more", matches async fetch, etc.)
    if (ctx.watchAdditions) {
      const root = document.getElementById(ctx.observeId);
      if (root) {
        _observer = new MutationObserver(function (muts) {
          let added = false;
          muts.forEach(function (m) {
            m.addedNodes.forEach(function (n) {
              if (n.nodeType === 1 && n.classList && n.classList.contains(ctx.cardClass)) {
                ctx.reformatCardDate(n);
                added = true;
              }
            });
          });
          if (!added) return;
          indexCards();
          // Apply current filter quietly to new cards (no fade — initial entrance is inline GSAP's job)
          const now = new Date();
          _state.cards.forEach(function (entry) {
            const visible = withinRange(entry.date, _state.filter, now);
            if (visible) entry.el.classList.remove('naf-hidden');
            else         entry.el.classList.add('naf-hidden');
          });
          const visibleCount = _state.cards.filter(function (e) {
            return withinRange(e.date, _state.filter, now);
          }).length;
          if (_state.emptyEl) {
            if (visibleCount === 0) _state.emptyEl.classList.add('is-visible');
            else                    _state.emptyEl.classList.remove('is-visible');
          }
        });
        _observer.observe(root, { childList: true });
      }
    }

    // Wire pill clicks
    wrap.querySelectorAll('.naf-pill').forEach(function (pill) {
      on(pill, 'click', function () {
        if (pill.classList.contains('is-active')) return;
        wrap.querySelectorAll('.naf-pill').forEach(function (p) { p.classList.remove('is-active'); });
        pill.classList.add('is-active');
        // Centre the active pill on horizontally-scrolled mobile bars
        try {
          pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        } catch (e) {}
        applyFilter(pill.dataset.nafFilter);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ===== NEW FEATURE END: ADVANCED NEWS & MATCH FILTER SYSTEM =====
})();
