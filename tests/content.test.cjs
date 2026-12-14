const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function node(tagName, key) {
    return {
        tagName, dataset: { contentKey: key }, children: [],
        append(...items) { this.children.push(...items); }, replaceChildren() { this.children = []; },
        hasAttribute() { return false; }, querySelector() { return null; },
        classList: { contains: () => false },
    };
}

async function withDocument(selectors, action) {
    const api = await import('../js/site-content.js');
    const previous = global.document;
    global.document = {
        title: 'Upravená stránka',
        getElementById: (id) => (selectors['#' + id] || [])[0] || null,
        querySelectorAll: (selector) => selectors[selector] || [],
        querySelector: (selector) => (selectors[selector] || [])[0] || null,
        createElement: (tag) => node(tag.toUpperCase()),
        createTextNode: (value) => ({ nodeType: 3, textContent: value }),
    };
    try { await action(api); }
    finally { if (previous) global.document = previous; else delete global.document; }
}

test('edited text stays plain text and retains deliberate line breaks', async () => {
    const heading = node('H1', 'home.h1.0');
    await withDocument({ '[data-content-key]': [heading] }, ({ applyContent }) => {
        applyContent([{ key: 'home.h1.0', value: '<img src=x onerror=alert(1)>\nSilnejší každý deň' }]);
        assert.equal(heading.children[0].nodeType, 3);
        assert.equal(heading.children[0].textContent, '<img src=x onerror=alert(1)>');
        assert.equal(heading.children[1].tagName, 'BR');
        assert.equal(heading.children[2].textContent, 'Silnejší každý deň');
    });
});

test('structured data follows edited contacts and removes stale map coordinates', async () => {
    const script = { textContent: JSON.stringify({ '@graph': [
        { '@id': 'https://strengthoflife.sk/#business', telephone: 'old', email: 'old', geo: { latitude: 49 }, hasMap: 'old map' },
        { '@id': 'https://strengthoflife.sk/about.html#webpage', name: 'old', description: 'old' },
        { '@id': 'https://strengthoflife.sk/#miroslav-hajek', sameAs: ['old personal'] },
    ] }) };
    await withDocument({ '#site-structured-data': [script], 'meta[name="description"]': [{ content: 'Nový popis' }] }, ({ syncStructuredData }) => {
        syncStructuredData(new Map([
            ['contact.phone', '+421 900 123 456'], ['contact.email', 'trener@example.com'],
            ['contact.instagram', '@strength_of_life_'], ['contact.address', 'Nová 2\n010 01 Žilina, Slovensko'],
            ['contact.personal_instagram', '@miroslav_hajek_tri'],
        ]));
        const [business, page, person] = JSON.parse(script.textContent)['@graph'];
        assert.equal(business.telephone, '+421900123456');
        assert.equal(business.email, 'trener@example.com');
        assert.equal(business.address.addressLocality, 'Žilina');
        assert.equal(business.address.postalCode, '010 01');
        assert.equal(business.geo, undefined);
        assert.equal(business.hasMap, undefined);
        assert.deepEqual(business.sameAs, ['https://www.instagram.com/strength_of_life_/']);
        assert.deepEqual(person.sameAs, ['https://www.instagram.com/miroslav_hajek_tri/']);
        assert.equal(page.name, 'Upravená stránka');
        assert.equal(page.description, 'Nový popis');
    });
});

test('changing a training group updates the value received with the form', async () => {
    const label = node('SPAN', 'kids.group.0');
    const input = { value: 'old time' };
    label.hasAttribute = (name) => name === 'data-content-option';
    label.closest = () => ({ querySelector: () => input });
    await withDocument({ '[data-content-key]': [label] }, ({ applyContent }) => {
        applyContent([{ key: 'kids.group.0', value: 'Pondelok 17:00 – mladší' }]);
        assert.equal(input.value, 'Pondelok 17:00 – mladší');
    });
});

test('contact edits also update telephone, WhatsApp, e-mail and Instagram links', async () => {
    const phone = node('A');
    const callButton = node('A'); callButton.classList.contains = () => true; callButton.textContent = 'Zavolať';
    const email = node('A'); const instagram = node('A'); const whatsapp = node('A');
    const personal = node('A'); personal.dataset.instagram = 'personal'; personal.href = 'https://www.instagram.com/miroslav_hajek_tri/';
    await withDocument({
        'a[href^="tel:"]': [phone, callButton], 'a[href^="https://wa.me/"]': [whatsapp],
        'a[href^="mailto:"]': [email], 'a[href^="https://www.instagram.com/"]': [instagram, personal],
    }, ({ applyContent }) => {
        applyContent([
            { key: 'contact.phone', value: '+421 900 123 456' },
            { key: 'contact.email', value: 'trener@example.com' },
            { key: 'contact.instagram', value: 'strength_of_life_' },
        ]);
        assert.equal(phone.href, 'tel:+421900123456');
        assert.equal(whatsapp.href, 'https://wa.me/421900123456');
        assert.equal(email.href, 'mailto:trener%40example.com');
        assert.equal(email.textContent, 'trener@example.com');
        assert.equal(callButton.textContent, 'Zavolať');
        assert.equal(instagram.href, 'https://www.instagram.com/strength_of_life_/');
        assert.equal(personal.href, 'https://www.instagram.com/miroslav_hajek_tri/');
        applyContent([{ key: 'contact.personal_instagram', value: 'miroslav_hajek_tri' }]);
        assert.equal(instagram.href, 'https://www.instagram.com/strength_of_life_/');
        assert.equal(personal.textContent, 'Osobný IG: @miroslav_hajek_tri');
    });
});

test('every editable field has a unique safe key and a valid default', () => {
    const pages = JSON.parse(fs.readFileSync(path.join(__dirname, '../admin/content-fields.json')));
    const keys = new Set();
    for (const page of pages) for (const field of page.fields) {
        assert.match(field.key, /^[a-z][a-z0-9_.-]{2,100}$/);
        assert.ok(!keys.has(field.key), field.key); keys.add(field.key);
        assert.ok(field.default.length <= field.max, field.key);
    }
    assert.ok(keys.has('contact.email'));
    assert.ok(keys.has('kids.group.0'));
});
