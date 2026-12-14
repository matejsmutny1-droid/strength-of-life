const { test } = require('node:test');
const assert = require('node:assert/strict');
const seed = require('../data/reviews-manual.json');
const api = import('../js/reviews-data.js');

test('manual review input rejects external links, invalid ratings and impossible dates', async () => {
    const { validateManualReview } = await api;
    const value = seed.reviews[0].value;
    for (const change of [{ rating: 0 }, { rating: 6 }, { rating: 4.5 }, { author: ' ' }, { source: 'javascript:alert(1)' }, { source: 'https://google.com@evil.test' }, { date: '2026-02-31' }, { text: 'a'.repeat(4001) }]) assert.throws(() => validateManualReview({ ...value, ...change }));
    assert.equal(validateManualReview({ ...value, text: '<img src=x onerror=alert(1)>' }).text, '<img src=x onerror=alert(1)>');
});

test('stored hiding takes precedence over bundled initial reviews', async () => {
    const { manualReviewSnapshot } = await api;
    const first = seed.reviews[0];
    const snapshot = manualReviewSnapshot(seed, [{ key: first.key, value: JSON.stringify({ ...first.value, published: false }) }]);
    assert.equal(snapshot.reviews.length, 2);
    assert.ok(!snapshot.reviews.some(review => review.name === first.value.author));
    assert.equal(snapshot.count, 6);
});

test('malformed stored override cannot revive a bundled review', async () => {
    const { manualReviewSnapshot } = await api;
    const snapshot = manualReviewSnapshot(seed, [{ key: seed.reviews[0].key, value: '{broken' }]);
    assert.equal(snapshot.reviews.length, 2);
});

test('all hidden reviews produce an empty section and lower ratings remain visible', async () => {
    const { manualReviewSnapshot } = await api;
    const hidden = seed.reviews.map(row => ({ key: row.key, value: JSON.stringify({ ...row.value, published: false }) }));
    assert.equal(manualReviewSnapshot(seed, hidden).reviews.length, 0);
    const lower = { key: 'reviews.item.lower', value: JSON.stringify({ ...seed.reviews[0].value, author: 'Iný klient', rating: 1, order: 1 }) };
    assert.equal(manualReviewSnapshot(seed, [lower]).reviews[0].rating, 1);
});

test('published must be a boolean and aggregate requires a checked date', async () => {
    const { validateManualReview, validateManualSummary, manualReviewSnapshot } = await api;
    assert.equal(validateManualReview({ ...seed.reviews[0].value, published: 'true' }).published, false);
    assert.throws(() => validateManualSummary({ rating: 5, count: 6 }));
    assert.throws(() => validateManualSummary({ rating: 5, count: 0, checkedAt: '2026-12-14' }));
    assert.equal(manualReviewSnapshot(seed, [{ key: 'reviews.summary', value: '{}' }]).rating, null);
});
