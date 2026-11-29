const { test } = require('node:test');
const assert = require('node:assert/strict');

const load = () => import('../js/offers-data.js');
const example = { title: 'Zimná príprava detí', slug: 'zimna-priprava', summary: 'Pravidelný pohyb pre deti počas zimnej sezóny.' };

test('Slovak titles generate usable addresses', async () => {
    const { slugify } = await load();
    assert.equal(slugify('  Zimná športová príprava – DETI!  '), 'zimna-sportova-priprava-deti');
    assert.ok(slugify('Dlhý názov '.repeat(30)).length <= 100);
    assert.ok(!slugify('Dlhý názov '.repeat(30)).endsWith('-'));
});

test('images accept only site images or generated storage keys', async () => {
    const { offerImageURL } = await load();
    assert.ok(offerImageURL('images/services5.jpg').endsWith('/images/services5.jpg'));
    assert.ok(offerImageURL('f8b6d3c1-a112-4e33-b114-202611290000.webp').includes('/site-offer-images/'));
    for (const bad of ['https://tracking.example/image.png', 'javascript:alert(1)', '../secret', 'x" onerror="alert(1)']) {
        assert.ok(offerImageURL(bad).endsWith('/images/hero.avif'));
    }
});

test('required content, limits and unique-address format are validated', async () => {
    const { validateOffer } = await load();
    assert.equal(validateOffer({ ...example, price: ' 85 € ' }).price, '85 €');
    assert.throws(() => validateOffer({ ...example, title: 'x' }), /názov/);
    assert.throws(() => validateOffer({ ...example, summary: '' }), /popis/);
    assert.throws(() => validateOffer({ ...example, slug: 'javascript:alert' }), /Adresa/);
    assert.throws(() => validateOffer({ ...example, description: 'x'.repeat(6001) }), /dlhé/);
});

test('public requests explicitly filter unpublished offers and bypass stale caches', async () => {
    const { readPublishedOffers } = await load();
    const originalFetch = global.fetch;
    const calls = [];
    global.fetch = async (url, options) => {
        calls.push({ url: new URL(url), options });
        return { ok: true, json: async () => [example] };
    };
    try {
        assert.deepEqual(await readPublishedOffers('zimna-priprava'), [example]);
        assert.equal(calls[0].url.searchParams.get('is_published'), 'eq.true');
        assert.equal(calls[0].url.searchParams.get('slug'), 'eq.zimna-priprava');
        assert.equal(calls[0].options.cache, 'no-store');
        assert.deepEqual(await readPublishedOffers('bad&or=(is_published.eq.false)'), []);
        assert.equal(calls.length, 1);
    } finally { global.fetch = originalFetch; }
});
