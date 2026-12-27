// FORTIFY 2.0 Home. Kunci API kekal di server. api/youtube.js tidak diubah.
const BASE = 'https://www.googleapis.com/youtube/v3/';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only.' });
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return res.status(500).json({ error: 'YOUTUBE_API_KEY is not set in Vercel.' });

  const get = async (path, params) => {
    const r = await fetch(BASE + path + '?' + new URLSearchParams({ ...params, key }));
    const j = await r.json();
    if (!r.ok) throw new Error(j.error?.errors?.[0]?.reason || 'error');
    return j.items || [];
  };
  const shape = (v, id) => ({
    id,
    title: v.snippet.title,
    channel: v.snippet.channelTitle,
    thumb: (v.snippet.thumbnails.medium || v.snippet.thumbnails.default).url
  });
  const search = async (days, extra) => (await get('search', {
    part: 'snippet', type: 'video', videoCategoryId: '10', videoEmbeddable: 'true',
    regionCode: 'MY', maxResults: '12',
    publishedAfter: new Date(Date.now() - days * 864e5).toISOString(), ...extra
  })).map(v => shape(v, v.id.videoId));

  const jobs = {
    popular: get('videos', {
      part: 'snippet,status', chart: 'mostPopular', regionCode: 'MY', videoCategoryId: '10', maxResults: '20'
    }).then(a => a.filter(v => v.status.embeddable).slice(0, 12).map(v => shape(v, v.id))),
    trending: search(7, { order: 'viewCount' }),
    fresh: search(14, { q: 'official music video' })
  };
  const names = Object.keys(jobs);
  const done = await Promise.allSettled(Object.values(jobs));
  const out = {};
  names.forEach((n, i) => { out[n] = done[i].status === 'fulfilled' ? done[i].value : []; });
  const failed = done.filter(d => d.status === 'rejected').length;
  if (failed === names.length) return res.status(502).json({ error: 'YouTube is not available right now. Try again later.' });
  // Cache di Vercel supaya kuota carian (100 sehari) tidak cepat habis
  res.setHeader('Cache-Control', failed ? 's-maxage=600' : 's-maxage=43200, stale-while-revalidate=3600');
  return res.status(200).json(out);
}
