/* ================================================================
   FC Vyshneve — Teams service (teams.js)
   Reads Team entities from Strapi. Depends on services/config.js.
   ================================================================ */
(function (global) {
  'use strict';
  // ===== NEW FEATURE START: CMS CONTENT LAYER =====
  const FCV = global.FCV = global.FCV || {};

  // ===== TEAM HERO IMAGE FIX START =====
  // Hero/banner image priority is editor-driven and identical on every
  // consumer (team-cards on teams.html AND hero on team1.html):
  //   1. Team.coverImage   (primary editorial image)
  //   2. Team.logo         (last-resort visual identity)
  //   3. static fallback   (so the page never shows a broken icon)
  // mapTeam now always returns an absolute, usable URL in `cover`.
  const COVER_FALLBACK = 'img/1.jpg';

  function pickCover(a) {
    if (a && a.coverImage) {
      const u = FCV.mediaUrl(a.coverImage, '');
      if (u) return u;
    }
    if (a && a.logo) {
      const u = FCV.mediaUrl(a.logo, '');
      if (u) return u;
    }
    return COVER_FALLBACK;
  }

  function mapTeam(entry) {
    if (!entry) return null;
    const a = entry.attributes ? entry.attributes : entry;
    return {
      slug:        a.slug || '',
      name:        a.name || '',
      shortDescription: a.shortDescription || '',
      foundedYear: a.foundedYear || null,
      stadium:     a.stadium || '',
      primaryColor:   a.primaryColor || '#a71f45',
      secondaryColor: a.secondaryColor || '#070709',
      featured:    !!a.featured,
      logo:        FCV.mediaUrl(a.logo, 'img/logo.png'),
      cover:       pickCover(a),
      coverIsFallback: pickCover(a) === COVER_FALLBACK,
    };
  }
  // ===== TEAM HERO IMAGE FIX END =====

  async function getTeams(opts) {
    opts = opts || {};
    const params = {
      'sort': 'name:asc',
      'pagination[pageSize]': opts.pageSize || 50,
      'populate': '*',
    };
    if (opts.featured) params['filters[featured][$eq]'] = 'true';
    const json = await FCV.apiFetch('/teams', params);
    return (json.data || []).map(mapTeam).filter(Boolean);
  }

  async function getTeamBySlug(slug) {
    const json = await FCV.apiFetch('/teams', {
      'filters[slug][$eq]': slug,
      'populate': '*',
      'pagination[pageSize]': 1,
    });
    const entry = (json.data || [])[0];
    return entry ? mapTeam(entry) : null;
  }

  FCV.TeamsService = { getTeams: getTeams, getTeamBySlug: getTeamBySlug, mapTeam: mapTeam };
  // ===== NEW FEATURE END: CMS CONTENT LAYER =====
})(window);
