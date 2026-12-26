// Vercel serverless function. The key lives only in the YOUTUBE_API_KEY environment variable.
const hits = new Map(); // best-effort rate limit, per server instance

export default async function handler(req, res) {
  const fail = (code, error) => res.status(code).json({ error });
  if (req.method !== 'GET') return fail(405, 'Method not allowed.');
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin') return fail(403, 'Not allowed.');
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return fail(500, 'The server has no YouTube API key yet.');

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0];
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (recent.length >= 10) return fail(429, 'Too many requests. Wait a minute and try again.');
  hits.set(ip, [...recent, now]);

  const q = String(req.query.q || '').trim().slice(0, 100);
  const ids = String(req.query.ids || '').split(',').filter(x => /^[\w-]{11}$/.test(x)).slice(0, 50);
  if (!q && !ids.length) return fail(400, 'Type something to search for.');
  const path = ids.length ? 'videos' : 'search';
  const params = ids.length
    ? { part: 'snippet', id: ids.join(',') }
    : { part: 'snippet', type: 'video', videoCategoryId: '10', videoEmbeddable: 'true',
        videoSyndicated: 'true', safeSearch: 'moderate', maxResults: '12', q };
  try {
    const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?` + new URLSearchParams({ ...params, key }));
    const j = await r.json();
    if (!r.ok) {
      const why = j.error?.errors?.[0]?.reason;
      return why === 'quotaExceeded' || why === 'rateLimitExceeded'
        ? fail(429, 'The daily search limit is used up. Try again after midnight Pacific time.')
        : fail(502, 'YouTube refused the request. Check the server’s API key settings.');
    }
    res.setHeader('Cache-Control', 's-maxage=3600');
    return res.status(200).json({
      items: j.items.map(v => ({
        id: typeof v.id === 'string' ? v.id : v.id.videoId,
        title: v.snippet.title,
        channel: v.snippet.channelTitle,
        thumb: (v.snippet.thumbnails.high || v.snippet.thumbnails.medium).url
      }))
    });
  } catch {
    return fail(502, 'Could not reach YouTube.');
  }
}
