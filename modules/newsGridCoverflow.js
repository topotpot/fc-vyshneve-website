/* ================================================================
   FC Vyshneve — News page Coverflow (newsGridCoverflow.js)

   Coverflow ефект навколо #newsGrid на news.html. Параметри ідентичні
   skiper-ui.com/v1/preview/skiper47:
     effect: 'coverflow', centeredSlides, loop, grabCursor,
     slidesPerView: 2.43, spaceBetween: 40,
     coverflowEffect: rotate=0 stretch=0 depth=100 modifier=2.5 noShadows
     pagination clickable.

   Картки .news-card не змінюються — їх DOM-вузли переїжджають
   усередину .swiper-slide один раз. Listeners на toggle-details,
   модальне вікно, фільтр, featured news — все на місці.
   ================================================================ */
(function () {
  'use strict';
  // ===== NEWS GRID COVERFLOW START =====

  const ENABLE_NEWS_GRID_COVERFLOW = true;
  if (!ENABLE_NEWS_GRID_COVERFLOW) return;

  const GRID_ID  = 'newsGrid';
  const CSS_HREF = 'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css';
  const JS_SRC   = 'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js';

  let _swiper    = null;
  let _gridObs   = null;
  let _scheduled = null;

  /* ── Swiper CSS (один раз) ────────────────────────────────── */
  function ensureSwiperCss() {
    if (document.querySelector('link[data-fcv-swiper]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = CSS_HREF;
    link.dataset.fcvSwiper = '1';
    document.head.appendChild(link);
  }

  /* ── Scoped overrides — діють тільки коли .news-grid-coverflow ── */
  function ensureScopedStyles() {
    if (document.getElementById('fcv-newsgrid-coverflow-styles')) return;
    const css = [
      /* контейнер: блок з власним max-width, прибираємо grid-параметри */
      '.news-grid-coverflow.swiper {',
      '  display: block !important;',
      '  grid-template-columns: none !important;',
      '  grid-auto-rows: auto !important;',
      '  gap: 0 !important;',
      '  align-items: initial !important;',
      '  max-width: 1280px;',
      '  margin: 0 auto;',
      '  padding: 24px 0 8px;',
      '}',
      /* slidesPerView 2.43 → бачимо центральний + 2 бокових = 3 картки */
      '.news-grid-coverflow .swiper-wrapper {',
      '  align-items: center;',
      '}',
      /* фіксована висота для рівного coverflow */
      '.news-grid-coverflow .swiper-slide {',
      '  height: 500px;',
      '  display: flex;',
      '  align-items: stretch;',
      '  box-sizing: border-box;',
      '}',
      '.news-grid-coverflow .swiper-slide > .news-card {',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  margin: 0 !important;',
      '  flex: 1 1 auto;',
      '}',
      /* pagination — як у прикладі */
      '.news-grid-coverflow > .swiper-pagination {',
      '  position: relative !important;',
      '  margin-top: 1.5rem;',
      '  text-align: center;',
      '}',
      '.news-grid-coverflow .swiper-pagination-bullet {',
      '  background: rgba(255,255,255,.28) !important;',
      '  opacity: 1 !important;',
      '  width: 8px;',
      '  height: 8px;',
      '  margin: 0 5px !important;',
      '  transition: background .25s ease, transform .25s ease;',
      '}',
      '.news-grid-coverflow .swiper-pagination-bullet-active {',
      '  background: rgba(197,47,90,.95) !important;',
      '  transform: scale(1.25);',
      '}',
      /* responsive — менші слайди на маленьких екранах */
      '@media (max-width: 768px) {',
      '  .news-grid-coverflow.swiper { padding: 16px 0 8px; }',
      '  .news-grid-coverflow .swiper-slide { height: 460px; }',
      '}',
      '@media (max-width: 480px) {',
      '  .news-grid-coverflow .swiper-slide { height: 420px; }',
      '}'
    ].join('\n');
    const style = document.createElement('style');
    style.id = 'fcv-newsgrid-coverflow-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  /* ── Lazy Swiper JS ───────────────────────────────────────── */
  function loadSwiperJs() {
    if (window.Swiper) return Promise.resolve(window.Swiper);
    const existing = document.querySelector('script[data-fcv-swiper]');
    if (existing) {
      return new Promise((resolve, reject) => {
        existing.addEventListener('load',  () => window.Swiper ? resolve(window.Swiper) : reject(new Error('Swiper undefined')));
        existing.addEventListener('error', () => reject(new Error('Swiper CDN failed')));
      });
    }
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = JS_SRC;
      s.defer = true;
      s.dataset.fcvSwiper = '1';
      s.onload  = () => window.Swiper ? resolve(window.Swiper) : reject(new Error('Swiper undefined after load'));
      s.onerror = () => reject(new Error('Swiper CDN unreachable'));
      document.head.appendChild(s);
    });
  }

  /* ── Helpers ──────────────────────────────────────────────── */
  function destroySwiper() {
    if (!_swiper) return;
    try { _swiper.destroy(true, true); } catch (e) {}
    _swiper = null;
  }

  function unwrap(grid) {
    if (grid.dataset.fcvCoverflow !== '1') return;
    const slides = grid.querySelectorAll('.swiper-slide:not(.swiper-slide-duplicate)');
    const cards  = [];
    slides.forEach(s => {
      const c = s.querySelector('.news-card');
      if (c) cards.push(c);
    });
    const wrap = grid.querySelector('.swiper-wrapper');
    const pag  = grid.querySelector('.swiper-pagination');
    if (wrap) wrap.remove();
    if (pag)  pag.remove();
    grid.classList.remove('swiper', 'news-grid-coverflow');
    delete grid.dataset.fcvCoverflow;
    cards.forEach(c => grid.appendChild(c));
  }

  function wrapAndInit(grid, Swiper) {
    const cards = Array.from(grid.querySelectorAll(':scope > .news-card'));
    if (!cards.length) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'swiper-wrapper';
    cards.forEach(card => {
      const slide = document.createElement('div');
      slide.className = 'swiper-slide';
      slide.appendChild(card);   // move, не clone
      wrapper.appendChild(slide);
    });
    const pagination = document.createElement('div');
    pagination.className = 'swiper-pagination';

    grid.classList.add('swiper', 'news-grid-coverflow');
    grid.appendChild(wrapper);
    grid.appendChild(pagination);
    grid.dataset.fcvCoverflow = '1';

    /* Конфіг повторює skiper47 — 1:1 параметри. loop вмикається тільки
       при >= 3 слайдах, інакше Swiper викидає попередження. */
    /* noSwipingSelector: натискання на кнопки / лінки всередині картки
       не запускають swipe-drag. Без цього Swiper фіксував будь-який
       мікро-рух як перетягування і блокував click → кнопка "Детальніше"
       іноді не спрацьовувала.
       threshold: 10 — drag починається тільки після зсуву на 10px,
       менші коливання обробляються як звичайний click. */
    _swiper = new Swiper(grid, {
      effect: 'coverflow',
      grabCursor: true,
      centeredSlides: true,
      loop: cards.length >= 3,
      slidesPerView: 1.1,
      spaceBetween: 40,
      threshold: 10,
      noSwipingSelector: 'button, a, .toggle-details',
      coverflowEffect: {
        rotate: 0,
        slideShadows: false,
        stretch: 0,
        depth: 100,
        modifier: 2.5,
      },
      pagination: {
        el: pagination,
        clickable: true,
      },
      breakpoints: {
        768:  { slidesPerView: 1.7 },
        1024: { slidesPerView: 2.43 },   /* видно 3 картки (1 центр + 2 бокових) */
      },
    });
  }

  /* ── Observer: вмикаємо/вимикаємо щоб не зловити власні мутації ── */
  function attachObserver() {
    detachObserver();
    const grid = document.getElementById(GRID_ID);
    if (!grid) return;
    _gridObs = new MutationObserver(scheduleRefresh);
    _gridObs.observe(grid, { childList: true });
  }

  function detachObserver() {
    if (_gridObs) { _gridObs.disconnect(); _gridObs = null; }
  }

  function scheduleRefresh() {
    if (_scheduled) clearTimeout(_scheduled);
    _scheduled = setTimeout(() => {
      _scheduled = null;
      refresh();
    }, 80);
  }

  function refresh() {
    const grid = document.getElementById(GRID_ID);
    if (!grid) return;

    // КРИТИЧНО: відключаємо observer, інакше наші ж мутації (move
    // карток у slides, додавання wrapper) запускають новий refresh →
    // нескінченний цикл переініціалізації.
    detachObserver();

    destroySwiper();
    unwrap(grid);

    const cards = grid.querySelectorAll(':scope > .news-card');
    if (!cards.length) {
      // Ще нема контенту (CMS bootstrap асинхронний) — просто чекаємо
      attachObserver();
      return;
    }

    loadSwiperJs().then(Swiper => {
      try {
        wrapAndInit(grid, Swiper);
      } catch (e) {
        console.warn('[FCV] News grid coverflow init failed — fallback to grid', e);
        try { unwrap(grid); } catch (_) {}
      }
      // Swiper робить свої внутрішні DOM-маніпуляції (loop clones,
      // тощо) — даємо 200ms відстоятися і тільки потім знову слухаємо.
      setTimeout(attachObserver, 200);
    }).catch(e => {
      console.warn('[FCV] Swiper CDN unavailable — keeping default grid', e);
      attachObserver();
    });
  }

  function init() {
    const grid = document.getElementById(GRID_ID);
    if (!grid) return;
    ensureSwiperCss();
    ensureScopedStyles();
    // Початкова спроба + слухач для подальших змін фільтра.
    scheduleRefresh();
    attachObserver();
  }

  /* ── Public destroy ───────────────────────────────────────── */
  window.__destroyNewsGridCoverflow = function () {
    detachObserver();
    if (_scheduled) { clearTimeout(_scheduled); _scheduled = null; }
    destroySwiper();
    const grid = document.getElementById(GRID_ID);
    if (grid) unwrap(grid);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ===== NEWS GRID COVERFLOW END =====
})();
