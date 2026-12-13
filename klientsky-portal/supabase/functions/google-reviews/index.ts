// Deploy only after Google Places access, billing/quota and the website's
// public Google Maps terms/privacy disclosures have been configured.
// Store GOOGLE_PLACES_API_KEY as a Supabase secret, never in the browser or Git.
const placeId = 'ChIJ4d1agon1FEcRcc3Hy6Y5djE';
const origins = new Set(['https://strengthoflife.sk', 'https://www.strengthoflife.sk', 'http://127.0.0.1:5500', 'http://localhost:5500']);

Deno.serve(async (request: Request) => {
    const origin = request.headers.get('Origin');
    const headers: Record<string, string> = {
        'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
        'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'apikey, content-type',
        'Vary': 'Origin',
    };
    if (origin && origins.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
    const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
    if (origin && !origins.has(origin)) return respond({ error: 'Origin not allowed.' }, 403);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'GET') return respond({ error: 'Method not allowed.' }, 405);
    const key = Deno.env.get('GOOGLE_PLACES_API_KEY');
    if (!key) return respond({ error: 'Review source is not connected.' }, 503);
    try {
        // Fixed business ID: this endpoint cannot proxy lookups for arbitrary places.
        // No persistence or CDN caching of Google review content.
        const response = await fetch(`https://places.googleapis.com/v1/places/${placeId}?languageCode=sk`, {
            headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'id,rating,userRatingCount,reviews' },
            signal: AbortSignal.timeout(7000),
        });
        if (!response.ok) return respond({ error: 'Review source is temporarily unavailable.' }, 502);
        const place = await response.json();
        if (place.id !== placeId) return respond({ error: 'Review source does not match.' }, 502);
        return respond({ id: place.id, rating: place.rating, userRatingCount: place.userRatingCount, reviews: place.reviews || [] });
    } catch { return respond({ error: 'Review source is temporarily unavailable.' }, 502); }
});
