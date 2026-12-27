
// FORTIFY 2.0 - Audius Music Search
// Public read-only API. No API key required for initial testing.

const BASE = 'https://api.audius.co/v1';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'GET only.' });
  }

  const q = String(req.query.q || '').trim();

  if (!q) {
    return res.status(400).json({ error: 'Search query is required.' });
  }

  try {
    const url = new URL(`${BASE}/tracks/search`);
    url.searchParams.set('query', q.slice(0, 120));
    url.searchParams.set('limit', '20');

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Audius returned ${response.status}`);
    }

    const result = await response.json();
    const tracks = (result.data || [])
      .filter(t => t.is_streamable && t.id)
      .map(t => ({
        id: String(t.id),
        title: t.title || 'Unknown title',
        artist: t.user?.name || 'Unknown artist',
        artwork:
          t.artwork?.['480x480'] ||
          t.artwork?.['150x150'] ||
          t.artwork?.['1000x1000'] ||
          null,
        duration: t.duration || 0,
        source: 'audius',
        streamUrl: `${BASE}/tracks/${encodeURIComponent(t.id)}/stream`,
        permalink: t.permalink
          ? `https://audius.co${t.permalink}`
          : null
      }));

    res.setHeader('Cache-Control', 's-maxage=60');
    return res.status(200).json({ tracks });

  } catch (error) {
    return res.status(502).json({
      error: 'Audius search is unavailable.',
      details: error.message
    });
  }
}
