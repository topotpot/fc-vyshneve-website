/* ================================================================
   FC Vyshneve — CMS API client (config.js)

   Thin runtime layer between the static cinematic frontend and the
   Strapi headless CMS. No build step required — plain browser JS.

   Override the API base before this script loads, e.g.:
     <script>window.FCV_API_URL = 'https://cms.fcvyshneve.com';</script>
   ================================================================ */
(function (global) {
  'use strict';
  // ===== NEW FEATURE START: CMS CONTENT LAYER =====

  const FCV = global.FCV = global.FCV || {};

  const CONFIG = {
    apiUrl:    (global.FCV_API_URL || 'http://localhost:1337').replace(/\/+$/, ''),
    apiPrefix: '/api',
    timeoutMs: 6000,
  };
  FCV.config = CONFIG;

  /* Resolve a Strapi/Cloudinary media field to an absolute URL.
     Handles both Strapi v5 (flattened) and v4 (data.attributes) shapes. */
  function mediaUrl(media, fallback) {
    if (!media) return fallback || '';
    const node = media.data !== undefined ? media.data : media;
    if (!node) return fallback || '';
    const attr = node.attributes ? node.attributes : node;
    let url = attr && attr.url;
    if (!url && attr && attr.formats) {
      const f = attr.formats;
      url = (f.medium && f.medium.url) || (f.small && f.small.url) || (f.thumbnail && f.thumbnail.url);
    }
    if (!url) return fallback || '';
    return /^https?:\/\//.test(url) ? url : CONFIG.apiUrl + url;
  }
  FCV.mediaUrl = mediaUrl;

  /* GET JSON from the CMS with an abort timeout.
     Rejects on timeout or non-2xx so callers can fall back to static content. */
  async function apiFetch(path, params) {
    const url = new URL(CONFIG.apiUrl + CONFIG.apiPrefix + path);
    if (params) {
      Object.keys(params).forEach(function (k) {
        if (params[k] !== undefined && params[k] !== null) url.searchParams.set(k, params[k]);
      });
    }
    const ctrl = new AbortController();
    const timer = setTimeout(function () { ctrl.abort(); }, CONFIG.timeoutMs);
    try {
      const res = await fetch(url.toString(), {
        signal: ctrl.signal,
        headers: { 'Accept': 'application/json' },
      });
      if (!res.ok) throw new Error('CMS responded ' + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }
  FCV.apiFetch = apiFetch;

  // ===== NEW FEATURE END: CMS CONTENT LAYER =====
})(window);
