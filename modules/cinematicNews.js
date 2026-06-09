(function () {
  'use strict';
  // ===== NEW FEATURE START: CINEMATIC NEWS FEED =====

  const ENABLE_CINEMATIC_NEWS = true;
  if (!ENABLE_CINEMATIC_NEWS) return;

  let _active = false;
  let _observer = null;
  const _injected = [];
  const _anims = [];

  window.__destroyCinematicNews = function () {
    if (!_active) return;
    document.body.classList.remove('cn-active');
    if (_observer) { _observer.disconnect(); _observer = null; }
    _injected.forEach(function (el) {
      if (el.parentNode) el.parentNode.removeChild(el);
    });
    _injected.length = 0;
    _anims.forEach(function (a) { try { a.kill(); } catch (e) {} });
    _anims.length = 0;
    const hero = document.querySelector('.page-hero');
    if (hero) hero.style.removeProperty('--cn-parallax-y');
    _active = false;
  };

  // Add the floating category tag overlaying the image
  function enhanceCard(card) {
    if (!card || card.dataset.cnEnhanced === '1') return;
    const img = card.querySelector('img');
    if (!img) return;
    const category = (img.getAttribute('alt') || '').trim();
    if (!category) { card.dataset.cnEnhanced = '1'; return; }
    const tag = document.createElement('span');
    tag.className = 'cn-tag';
    tag.textContent = category;
    card.insertBefore(tag, card.firstChild);
    _injected.push(tag);
    card.dataset.cnEnhanced = '1';
  }

  function init() {
    if (!document.querySelector('.featured-news') && !document.querySelector('.all-news')) return;

    document.body.classList.add('cn-active');
    _active = true;

    // Enhance existing cards (those already in DOM at init time)
    document.querySelectorAll('.news-grid .news-card').forEach(enhanceCard);

    // Observe future card additions
    const newsGrid = document.getElementById('newsGrid');
    if (newsGrid) {
      _observer = new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          m.addedNodes.forEach(function (n) {
            if (n.nodeType !== 1) return;
            if (n.classList && n.classList.contains('news-card')) enhanceCard(n);
          });
        });
      });
      _observer.observe(newsGrid, { childList: true });
    }

    // ── GSAP ──────────────────────────────────────────────────
    if (typeof gsap === 'undefined') return;
    gsap.registerPlugin(ScrollTrigger);

    // Page hero: parallax watermark via CSS variable
    const hero = document.querySelector('.page-hero');
    if (hero) {
      const st = ScrollTrigger.create({
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        scrub: 1.2,
        onUpdate: function (self) {
          hero.style.setProperty('--cn-parallax-y', (self.progress * -36).toFixed(2) + 'px');
        },
      });
      _anims.push(st);
    }

    // Featured card: cinematic entrance with blur-to-focus on image
    const featured = document.querySelector('.featured-card');
    if (featured) {
      const featAnim = gsap.from(featured, {
        opacity: 0,
        y: 44,
        scale: .985,
        duration: 1.15,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.featured-news',
          start: 'top 82%',
          toggleActions: 'play none none none',
        },
      });
      _anims.push(featAnim);

      const featImg = featured.querySelector('img');
      if (featImg) {
        const blurAnim = gsap.from(featImg, {
          filter: 'blur(14px) brightness(.6)',
          scale: 1.06,
          duration: 1.4,
          ease: 'power3.out',
          delay: .15,
          clearProps: 'filter',
          scrollTrigger: {
            trigger: '.featured-news',
            start: 'top 82%',
            toggleActions: 'play none none none',
          },
        });
        _anims.push(blurAnim);
      }
    }

    // Section headings: subtle slide-in
    gsap.utils.toArray('.featured-news > h2, .all-news > h2').forEach(function (h) {
      const a = gsap.from(h, {
        opacity: 0,
        x: -20,
        duration: .65,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: h,
          start: 'top 90%',
          toggleActions: 'play none none none',
        },
      });
      _anims.push(a);
    });

    // Initial news-grid cards: staggered reveal
    // (The inline script's gsap.from runs only when GSAP is loaded — which
    // it isn't during the initial loadNews() call, so initial cards have no
    // entrance. We handle them here.)
    const initialCards = document.querySelectorAll('.news-grid .news-card');
    if (initialCards.length) {
      const a = gsap.from(initialCards, {
        opacity: 0,
        y: 32,
        stagger: .12,
        duration: .82,
        ease: 'power3.out',
        clearProps: 'filter',
        scrollTrigger: {
          trigger: '.all-news',
          start: 'top 80%',
          toggleActions: 'play none none none',
        },
      });
      _anims.push(a);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ===== NEW FEATURE END: CINEMATIC NEWS FEED =====
})();
