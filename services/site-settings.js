/* ================================================================
   FC Vyshneve — Site Settings service (site-settings.js)
   Reads the Strapi singleton at /api/site-setting and maps it to a
   flat object. Returns null when the singleton has no entry or
   when public find permission is not yet enabled (HTTP 404).
   Depends on services/config.js.
   ================================================================ */
(function (global) {
  'use strict';
  // ===== NEW FEATURE START: CMS CONTENT LAYER =====
  const FCV = global.FCV = global.FCV || {};

  function mapSettings(entry) {
    if (!entry) return null;
    const a = entry.attributes ? entry.attributes : entry;
    return {
      clubName:    a.clubName || 'ФК Вишневе',
      heroText:    a.heroText || '',
      footerText:  a.footerText || '',
      logo:        FCV.mediaUrl(a.logo,      'img/logo.png'),
      heroImage:   FCV.mediaUrl(a.heroImage, ''),
      contacts:    a.contacts    || null,
      socialLinks: a.socialLinks || null,
      sponsors:    Array.isArray(a.sponsors) ? a.sponsors : [],
    };
  }

  async function getSiteSettings() {
    try {
      const json = await FCV.apiFetch('/site-setting', { 'populate': '*' });
      return mapSettings(json && (json.data || null));
    } catch (e) {
      // 404 / 403 are normal until the editor publishes the singleton
      // and enables Public→find. Caller can fall back gracefully.
      return null;
    }
  }

  FCV.SiteSettingsService = {
    getSiteSettings: getSiteSettings,
    mapSettings: mapSettings,
  };
  // ===== NEW FEATURE END: CMS CONTENT LAYER =====
})(window);
