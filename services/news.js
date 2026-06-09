/* ================================================================
   FC Vyshneve — News service (news.js)

   Reads News articles from Strapi and maps each entity to the flat
   shape the existing static renderer in news.html expects:
     { slug, category, date, title, text, author, img, featured }

   Dates are emitted as DD.MM.YYYY so the cinematic date parsers in
   cinematicNews.js / nmsAdvanced.js keep working unchanged.

   Depends on services/config.js (window.FCV).
   ================================================================ */
(function (global) {
  'use strict';
  // ===== NEW FEATURE START: CMS CONTENT LAYER =====

  const FCV = global.FCV = global.FCV || {};

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function toDdMmYyyy(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear();
  }

  /* Strapi entity → renderer shape. Tolerant of v4/v5 response shapes. */
  function mapArticle(entry) {
    if (!entry) return null;
    const a = entry.attributes ? entry.attributes : entry;
    // ===== NEWS UX REWORK START =====
    // `iso` exposes the raw publishedAt for data-first filtering by date
    // (date picker / latest-30-days view). `date` stays DD.MM.YYYY for
    // display compatibility with existing renderers.
    const isoSource = a.publishedAt || a.createdAt || '';
    return {
      slug:     a.slug || '',
      category: a.category || 'Новини',
      date:     toDdMmYyyy(isoSource),
      iso:      isoSource,
      title:    a.title || '',
      text:     a.excerpt || '',
      author:   a.author || 'Прес-служба клубу',
      img:      FCV.mediaUrl(a.coverImage, 'img/3.jpg'),
      featured: !!a.featured,
    };
    // ===== NEWS UX REWORK END =====
  }

  /* getNews({ category, featured, pageSize }) → Promise<Array> */
  async function getNews(opts) {
    opts = opts || {};
    const params = {
      'sort':                   'publishedAt:desc',
      'pagination[pageSize]':   opts.pageSize || 24,
      'populate':               'coverImage',
    };
    if (opts.category) params['filters[category][$eq]'] = opts.category;
    if (opts.featured) params['filters[featured][$eq]'] = 'true';

    const json = await FCV.apiFetch('/news-articles', params);
    return (json.data || []).map(mapArticle).filter(Boolean);
  }

  async function getFeaturedNews() {
    const list = await getNews({ featured: true, pageSize: 1 });
    return list[0] || null;
  }

  async function getNewsBySlug(slug) {
    const json = await FCV.apiFetch('/news-articles', {
      'filters[slug][$eq]': slug,
      'populate':           '*',
      'pagination[pageSize]': 1,
    });
    const entry = (json.data || [])[0];
    return entry ? mapArticle(entry) : null;
  }

  FCV.NewsService = {
    getNews: getNews,
    getFeaturedNews: getFeaturedNews,
    getNewsBySlug: getNewsBySlug,
    mapArticle: mapArticle,
    toDdMmYyyy: toDdMmYyyy,
  };

  // ===== NEW FEATURE END: CMS CONTENT LAYER =====
})(window);
