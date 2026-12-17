// Связь с таблицей друзей (Supabase). Пока в config.js пусто, игра работает без неё.
(function () {
  'use strict';
  const { url, key } = window.CONFIG;
  async function rpc(name, body) {
    const headers = { apikey: key, 'Content-Type': 'application/json' };
    if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
    const res = await fetch(`${url}/rest/v1/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(body) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }
  window.Net = {
    enabled: !!(url && key),
    newId: () => '10000000-1000-4000-8000-100000000000'.replace(/[018]/g,
      c => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)),
    async sync(s, day) {
      const me = { p_id: s.id, p_name: s.name };
      await rpc('submit_score', { ...me, p_floor: s.best, p_kills: s.stats.kills, p_fish: s.stats.fish });
      if (s.daily && s.daily.day === day) await rpc('submit_daily', { ...me, p_day: day, p_floor: s.daily.floor, p_kills: s.daily.kills });
      if (s.ghostOut) await rpc('add_ghost', { ...me, p_floor: s.ghostOut.floor });
      return { ...await rpc('board', { p_id: s.id, p_day: day }), day };
    },
  };
})();
