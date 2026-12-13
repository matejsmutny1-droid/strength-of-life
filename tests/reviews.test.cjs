const { test } = require('node:test');
const assert = require('node:assert/strict');
const config = require('../data/google-reviews.json');
const api = import('../js/reviews.js');

const review = (rating = 5) => ({
    rating, text: { text: 'Skúsenosť klienta' }, relativePublishTimeDescription: 'pred týždňom',
    googleMapsUri: 'https://www.google.com/maps/reviews/example',
    authorAttribution: { displayName: 'Klient', uri: 'https://www.google.com/maps/contrib/example', photoUri: 'https://lh3.googleusercontent.com/example' },
});

test('rejects reviews from another business and never invents an aggregate', async () => {
    const { normalizeReviews } = await api;
    assert.throws(() => normalizeReviews({ id: 'another-place' }, config.placeId));
    const empty = normalizeReviews({ id: config.placeId, rating: 5, userRatingCount: 0 }, config.placeId);
    assert.deepEqual(empty, { count: null, rating: null, reviews: [] });
    assert.equal(normalizeReviews({ id: config.placeId, rating: 8, userRatingCount: 2 }, config.placeId).rating, null);
});

test('retains Google order and lower ratings, limiting the result to five cards', async () => {
    const { normalizeReviews } = await api;
    const result = normalizeReviews({ id: config.placeId, rating: 3.2, userRatingCount: 6, reviews: [1, 5, 2, 4, 3, 5].map(review) }, config.placeId);
    assert.deepEqual(result.reviews.map(item => item.rating), [1, 5, 2, 4, 3]);
    assert.equal(result.rating, 3.2);
    assert.equal(result.count, 6);
});

test('rejects unsafe source links and discards untrusted avatars and author URLs', async () => {
    const { normalizeReviews, googleURL } = await api;
    for (const url of ['javascript:alert(1)', 'http://www.google.com/maps', 'https://google.com.evil.test/maps', 'https://google.com@evil.test']) assert.equal(googleURL(url), null);
    const unsafe = review(); unsafe.googleMapsUri = 'https://evil.test/review';
    const valid = review(); valid.authorAttribution.uri = 'javascript:alert(1)'; valid.authorAttribution.photoUri = 'https://evil.test/pixel';
    const result = normalizeReviews({ id: config.placeId, reviews: [unsafe, valid] }, config.placeId);
    assert.equal(result.reviews.length, 1);
    assert.equal(result.reviews[0].authorURL, null);
    assert.equal(result.reviews[0].avatar, null);
});

function node(tag) {
    const classes = new Set();
    return { tag, children: [], attrs: {}, events: {}, hidden: true,
        append(...items) { this.children.push(...items); }, replaceChildren() { this.children = []; },
        setAttribute(key, value) { this.attrs[key] = value; }, addEventListener(event, callback) { this.events[event] = callback; },
        classList: { add(value) { classes.add(value); }, toggle(value) { if (classes.delete(value)) return false; classes.add(value); return true; } },
        set innerHTML(_) { throw new Error('Review data must never be treated as HTML'); },
    };
}

test('renders untrusted text literally, expands long reviews, and hides empty results', async () => {
    const { normalizeReviews, renderReviews } = await api;
    const nodes = { 'reviews-list': node('div'), 'reviews-rating': node('div'), 'reviews-list-note': node('p') };
    const previous = global.document;
    global.document = { getElementById: id => nodes[id], createElement: node };
    try {
        const long = review(); long.text.text = '<img src=x onerror=alert(1)>' + ' text'.repeat(70);
        long.authorAttribution.displayName = '<script>alert(1)</script>';
        renderReviews(normalizeReviews({ id: config.placeId, reviews: [long] }, config.placeId), config);
        const card = nodes['reviews-list'].children[0];
        assert.equal(card.children.find(item => item.tag === 'blockquote').textContent, long.text.text);
        const button = card.children.find(item => item.tag === 'button');
        assert.equal(button.attrs['aria-expanded'], 'false');
        button.events.click(); assert.equal(button.attrs['aria-expanded'], 'true');
        assert.equal(nodes['reviews-list'].hidden, false);
        assert.equal(nodes['reviews-rating'].hidden, true);
        renderReviews({ reviews: [], rating: null, count: null }, config);
        assert.equal(nodes['reviews-list'].hidden, true);
        assert.equal(nodes['reviews-list-note'].hidden, true);
        assert.equal(nodes['reviews-list'].children.length, 0);
    } finally { if (previous) global.document = previous; else delete global.document; }
});
