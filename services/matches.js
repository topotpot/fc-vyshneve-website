/* ================================================================
   FC Vyshneve — Matches service (matches.js)
   Reads Match entities from Strapi. Depends on services/config.js.

   Dates emitted as DD.MM.YYYY + HH:MM so the cinematic match/date
   parsers (cinematicMatches.js, nmsAdvanced.js) keep working.
   ================================================================ */
(function (global) {
  'use strict';
  // ===== NEW FEATURE START: CMS CONTENT LAYER =====
  const FCV = global.FCV = global.FCV || {};

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function teamName(rel, fallback) {
    if (!rel) return fallback || '';
    const node = rel.data ? rel.data : rel;
    const attr = node && node.attributes ? node.attributes : node;
    return (attr && attr.name) || fallback || '';
  }

  function mapMatch(entry) {
    if (!entry) return null;
    const a = entry.attributes ? entry.attributes : entry;
    const d = a.matchDate ? new Date(a.matchDate) : null;
    const valid = d && !isNaN(d);
    return {
      home:        teamName(a.homeTeam, 'ФК Вишневе'),
      away:        teamName(a.awayTeam, ''),
      homeScore:   a.homeScore != null ? a.homeScore : null,
      awayScore:   a.awayScore != null ? a.awayScore : null,
      date:        valid ? pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() : '',
      time:        valid ? pad(d.getHours()) + ':' + pad(d.getMinutes()) : '',
      iso:         a.matchDate || '',
      stadium:     a.stadium || '',
      competition: a.competition || '',
      status:      a.matchStatus || 'upcoming',
      type:        a.matchType || 'home',
      featured:    !!a.featured,
      cover:       FCV.mediaUrl(a.coverImage, ''),
    };
  }

  async function getMatches(opts) {
    opts = opts || {};
    const params = {
      'sort': 'matchDate:desc',
      'pagination[pageSize]': opts.pageSize || 50,
      'populate': '*',
    };
    if (opts.status)   params['filters[matchStatus][$eq]'] = opts.status;
    if (opts.featured) params['filters[featured][$eq]'] = 'true';
    const json = await FCV.apiFetch('/matches', params);
    return (json.data || []).map(mapMatch).filter(Boolean);
  }

  async function getFeaturedMatch() {
    const list = await getMatches({ featured: true, pageSize: 1 });
    return list[0] || null;
  }

  FCV.MatchesService = {
    getMatches: getMatches,
    getFeaturedMatch: getFeaturedMatch,
    mapMatch: mapMatch,
  };
  // ===== NEW FEATURE END: CMS CONTENT LAYER =====
})(window);
