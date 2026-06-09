/* ================================================================
   FC Vyshneve — Players service (players.js)
   Reads Player entities from Strapi. Depends on services/config.js.
   ================================================================ */
(function (global) {
  'use strict';
  // ===== NEW FEATURE START: CMS CONTENT LAYER =====
  const FCV = global.FCV = global.FCV || {};

  function mapPlayer(entry) {
    if (!entry) return null;
    const a = entry.attributes ? entry.attributes : entry;
    const teamNode = a.team && a.team.data ? a.team.data : a.team;
    const teamAttr = teamNode && teamNode.attributes ? teamNode.attributes : teamNode;
    return {
      slug:        a.slug || '',
      fullName:    a.fullName || '',
      number:      a.number != null ? a.number : null,
      position:    a.position || '',
      age:         a.age != null ? a.age : null,
      nationality: a.nationality || '',
      height:      a.height || null,
      weight:      a.weight || null,
      preferredFoot: a.preferredFoot || '',
      shortBio:    a.shortBio || '',
      featured:    !!a.featured,
      captain:     !!a.captain,
      photo:       FCV.mediaUrl(a.photo, 'img/1.jpg'),
      teamSlug:    teamAttr ? teamAttr.slug : null,
      teamName:    teamAttr ? teamAttr.name : null,
    };
  }

  async function getPlayers(opts) {
    opts = opts || {};
    const params = {
      'sort': 'number:asc',
      'pagination[pageSize]': opts.pageSize || 100,
      'populate': '*',
    };
    if (opts.teamSlug) params['filters[team][slug][$eq]'] = opts.teamSlug;
    if (opts.featured) params['filters[featured][$eq]'] = 'true';
    if (opts.position) params['filters[position][$eq]'] = opts.position;
    const json = await FCV.apiFetch('/players', params);
    return (json.data || []).map(mapPlayer).filter(Boolean);
  }

  async function getPlayerBySlug(slug) {
    const json = await FCV.apiFetch('/players', {
      'filters[slug][$eq]': slug,
      'populate': '*',
      'pagination[pageSize]': 1,
    });
    const entry = (json.data || [])[0];
    return entry ? mapPlayer(entry) : null;
  }

  FCV.PlayersService = {
    getPlayers: getPlayers,
    getPlayerBySlug: getPlayerBySlug,
    mapPlayer: mapPlayer,
  };
  // ===== NEW FEATURE END: CMS CONTENT LAYER =====
})(window);
