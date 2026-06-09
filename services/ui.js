/* ================================================================
   FC Vyshneve — UI state helpers (ui.js)

   Shared loading / empty / error states for CMS-driven pages.
   No external CSS file — styles are injected once on load.
   Depends on window.FCV (config.js).
   ================================================================ */
(function (global) {
  'use strict';
  // ===== NEW FEATURE START: CMS CONTENT LAYER =====
  const FCV = global.FCV = global.FCV || {};

  function ensureStyles() {
    if (document.getElementById('fcv-ui-styles')) return;
    const css = `
      .fcv-state{display:flex;flex-direction:column;align-items:center;justify-content:center;
        gap:.65rem;padding:var(--sp-10,2.5rem) var(--sp-6,1.5rem);text-align:center;
        font-family:var(--f-heading,'Oswald',sans-serif);letter-spacing:.18em;
        text-transform:uppercase;color:rgba(255,255,255,.5);font-size:.66rem;font-weight:500;
        min-height:200px;width:100%;box-sizing:border-box;}
      .fcv-state__icon{font-size:1.5rem;color:rgba(167,31,69,.55);margin-bottom:.25rem;}
      .fcv-state__title{font-family:var(--f-number,'Bebas Neue',sans-serif);font-size:1.45rem;
        letter-spacing:.04em;color:rgba(255,255,255,.78);text-transform:none;}
      .fcv-state__text{max-width:48ch;line-height:1.6;letter-spacing:.06em;font-size:.7rem;
        color:rgba(255,255,255,.45);}
      .fcv-state--loading .fcv-state__spinner{width:36px;height:36px;border-radius:50%;
        border:2px solid rgba(255,255,255,.08);border-top-color:rgba(197,47,90,.85);
        animation:fcvSpin 1s linear infinite;}
      @keyframes fcvSpin{to{transform:rotate(360deg);}}
      .fcv-state--error .fcv-state__icon{color:#e07385;}
      .fcv-state--error .fcv-state__title{color:rgba(245,245,247,.9);}
      .fcv-state__hint{font-size:.6rem;letter-spacing:.18em;color:rgba(255,255,255,.32);
        margin-top:.4rem;}
    `;
    const style = document.createElement('style');
    style.id = 'fcv-ui-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  function nodeOrSel(target) {
    return typeof target === 'string' ? document.querySelector(target) : target;
  }

  function setState(target, html) {
    const el = nodeOrSel(target);
    if (!el) return;
    ensureStyles();
    el.innerHTML = html;
  }

  function loading(target, text) {
    setState(target,
      '<div class="fcv-state fcv-state--loading">' +
      '<div class="fcv-state__spinner" aria-hidden="true"></div>' +
      '<div class="fcv-state__text">' + (text || 'Завантаження…') + '</div>' +
      '</div>'
    );
  }

  function empty(target, title, hint) {
    setState(target,
      '<div class="fcv-state fcv-state--empty">' +
      '<div class="fcv-state__icon"><i class="fa-regular fa-folder-open" aria-hidden="true"></i></div>' +
      '<div class="fcv-state__title">' + (title || 'Поки що немає матеріалів') + '</div>' +
      (hint ? '<div class="fcv-state__hint">' + hint + '</div>' : '') +
      '</div>'
    );
  }

  function error(target, title, err) {
    if (err) console.error('[FCV]', title, err);
    setState(target,
      '<div class="fcv-state fcv-state--error">' +
      '<div class="fcv-state__icon"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i></div>' +
      '<div class="fcv-state__title">' + (title || 'Не вдалося завантажити') + '</div>' +
      '<div class="fcv-state__hint">Перевірте, що Strapi запущено та публічні дозволи увімкнено.</div>' +
      '</div>'
    );
  }

  function clear(target) {
    const el = nodeOrSel(target);
    if (el) el.innerHTML = '';
  }

  /* ── Global image-error fallback ─────────────────────────────
     Any <img> that 404s (broken Cloudinary link, deleted Strapi
     upload, typo in fallback path) gets swapped to a placeholder
     once, so the page never shows the browser's broken-image icon.
     Capture phase listener catches image errors (which don't bubble). */
  const ENABLE_IMG_FALLBACK = true;
  const IMG_FALLBACK = 'img/logo.png';
  function onImgError(e) {
    const t = e.target;
    if (!t || t.tagName !== 'IMG') return;
    if (t.dataset.fcvFallbackApplied === '1') return;
    if (t.src && t.src.indexOf(IMG_FALLBACK) !== -1) return;
    t.dataset.fcvFallbackApplied = '1';
    t.src = IMG_FALLBACK;
    t.style.opacity = '.55';
    t.style.objectFit = 'contain';
  }
  if (ENABLE_IMG_FALLBACK) {
    document.addEventListener('error', onImgError, true);
  }

  FCV.UI = { loading: loading, empty: empty, error: error, clear: clear };
  // ===== NEW FEATURE END: CMS CONTENT LAYER =====
})(window);
