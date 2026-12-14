export const REVIEW_PREFIX = 'reviews.item.';
export const REVIEW_SUMMARY_KEY = 'reviews.summary';

export function googleReviewURL(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && !url.username && !url.password && ['google.com', 'www.google.com', 'maps.google.com', 'maps.app.goo.gl'].includes(url.hostname) ? url.href : null;
    } catch { return null; }
}

export function validateManualReview(value) {
    const author = typeof value?.author === 'string' ? value.author.trim() : '';
    const text = typeof value?.text === 'string' ? value.text.trim() : '';
    const rating = Number(value?.rating);
    const source = googleReviewURL(value?.source);
    const date = typeof value?.date === 'string' ? value.date : '';
    if (!author || author.length > 160) throw new Error('Vyplňte meno autora do 160 znakov.');
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error('Vyberte skutočné hodnotenie od 1 do 5.');
    if (text.length > 4000) throw new Error('Text recenzie môže mať najviac 4 000 znakov.');
    if (!source) throw new Error('Vložte platný HTTPS odkaz na Google Maps alebo maps.app.goo.gl.');
    if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) throw new Error('Skontrolujte dátum recenzie.');
    const order = Number(value?.order ?? 0);
    if (!Number.isInteger(order) || order < 0 || order > 9999) throw new Error('Poradie musí byť celé číslo od 0 do 9999.');
    const result = { author, text, rating, source, date, excerpt: value.excerpt === true, published: value.published === true, order };
    if (JSON.stringify(result).length > 6000) throw new Error('Recenzia je príliš dlhá na uloženie. Skráťte text a ponechajte odkaz na celý originál.');
    return result;
}

export function validateManualSummary(value) {
    const rating = Number(value?.rating), count = Number(value?.count);
    const checkedAt = typeof value?.checkedAt === 'string' ? value.checkedAt : '';
    if (!Number.isFinite(rating) || rating < 1 || rating > 5 || !Number.isInteger(count) || count < 1 || count > 1000000) throw new Error('Vyplňte skutočný priemer 1–5 a celkový počet hodnotení z Google.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkedAt) || !Number.isFinite(Date.parse(checkedAt)) || new Date(checkedAt).toISOString().slice(0, 10) !== checkedAt) throw new Error('Vyplňte dátum overenia hodnotenia.');
    return { rating, count, checkedAt };
}

export function manualReviewEntries(seed, rows = []) {
    const entries = new Map((seed?.reviews || []).map(item => [item.key, { key: item.key, value: item.value, updated_at: null }]));
    for (const row of rows) {
        if (typeof row.key !== 'string' || !/^reviews\.item\.[a-z0-9-]{1,70}$/.test(row.key)) continue;
        try { entries.set(row.key, { ...row, value: JSON.parse(row.value) }); }
        catch { entries.delete(row.key); }
    }
    return [...entries.values()].flatMap(row => {
        try { return [{ ...row, value: validateManualReview(row.value) }]; }
        catch { return []; }
    }).sort((a, b) => a.value.order - b.value.order || a.key.localeCompare(b.key));
}

export function manualReviewSnapshot(seed, rows = []) {
    const stored = rows.find(row => row.key === REVIEW_SUMMARY_KEY);
    let summary;
    try { summary = validateManualSummary(stored ? JSON.parse(stored.value) : seed.summary); }
    catch { summary = { count: null, rating: null, checkedAt: '' }; }
    return { ...summary, reviews: manualReviewEntries(seed, rows).filter(row => row.value.published).map(({ value }) => ({
        name: value.author, text: value.text, rating: value.rating, source: value.source,
        date: value.date ? new Intl.DateTimeFormat('sk-SK', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value.date)) : '',
        authorURL: null, avatar: null, excerpt: value.excerpt,
    })) };
}
