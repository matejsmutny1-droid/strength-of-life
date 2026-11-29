const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const script = fs.readFileSync(require('node:path').join(__dirname, '../js/forms.js'), 'utf8');

function setup({ group = false, fetch = async () => ({ ok: true }) } = {}) {
    const listeners = new Map();
    const button = { textContent: 'Odoslať', disabled: false };
    const status = { textContent: '', classList: { toggle() {} }, focus() { this.focused = true; } };
    const choices = [0, 1, 2].map(() => ({ checked: false, validationMessage: '', setCustomValidity(message) { this.validationMessage = message; } }));
    let updateGroup;
    const choiceGroup = { dataset: {}, querySelectorAll: () => choices, addEventListener: (_, callback) => { updateGroup = callback; } };
    const form = {
        action: 'https://formspree.io/f/test',
        values: { name: 'Test', email: 'audit@example.com', message: 'Kontrola formulára' },
        querySelector: (selector) => selector === '[type="submit"]' ? button : status,
        querySelectorAll: () => group ? [choiceGroup] : [],
        reportValidity: () => !choices.some((choice) => choice.validationMessage),
        setAttribute() {}, removeAttribute() {},
        addEventListener: (event, callback) => listeners.set(event, callback),
    };
    const redirects = [];
    const calls = [];
    const timers = new Set();
    const context = {
        document: { querySelectorAll: () => [form], querySelector: () => null },
        window: {
            location: { href: 'https://example.github.io/strength-of-life/contact.html', assign: (url) => redirects.push(url) },
            setTimeout: (callback) => { timers.add(callback); return callback; },
            clearTimeout: (timer) => timers.delete(timer),
        },
        URL, AbortController,
        FormData: class { constructor(source) { this.values = { ...source.values }; } },
        fetch: (...args) => { calls.push(args); return fetch(...args); },
    };
    vm.runInNewContext(script, context);
    return { form, button, status, choices, redirects, calls, timers, change: () => updateGroup(), submit: () => listeners.get('submit')({ preventDefault() {} }) };
}

test('a group is mandatory, and any selected option satisfies it', async () => {
    const page = setup({ group: true });
    await page.submit();
    assert.equal(page.calls.length, 0);
    assert.match(page.choices[0].validationMessage, /Vyberte/);
    page.choices[1].checked = true;
    page.change();
    await page.submit();
    assert.equal(page.calls.length, 1);
    assert.equal(page.choices[0].validationMessage, '');
    page.choices[1].checked = false;
    page.change();
    assert.match(page.choices[0].validationMessage, /Vyberte/);
});

test('success submits once and redirects correctly from a project subdirectory', async () => {
    let resolve;
    const page = setup({ fetch: () => new Promise((done) => { resolve = done; }) });
    const pending = page.submit();
    await page.submit();
    assert.equal(page.calls.length, 1);
    assert.equal(page.button.disabled, true);
    assert.equal(page.calls[0][1].method, 'POST');
    assert.equal(page.calls[0][1].headers.Accept, 'application/json');
    resolve({ ok: true });
    await pending;
    assert.deepEqual(page.redirects, ['https://example.github.io/strength-of-life/success.html']);
    assert.equal(page.timers.size, 0);
});

for (const [name, fetch, expected] of [
    ['server failure', async () => ({ ok: false, status: 503 }), /Odoslanie sa nepodarilo/],
    ['rate limit', async () => ({ ok: false, status: 429 }), /dočasne vyťažený/],
    ['network failure', async () => { throw new TypeError('Failed to fetch'); }, /Odoslanie sa nepodarilo/],
    ['timeout', async () => { const error = new Error('Aborted'); error.name = 'AbortError'; throw error; }, /Pred opakovaním chvíľu počkajte/],
]) {
    test(`${name} keeps the entered data and allows retry without a success redirect`, async () => {
        const page = setup({ fetch });
        const original = { ...page.form.values };
        await page.submit();
        assert.match(page.status.textContent, expected);
        assert.equal(page.status.focused, true);
        assert.equal(page.button.disabled, false);
        assert.equal(page.button.textContent, 'Odoslať');
        assert.deepEqual(page.form.values, original);
        assert.equal(page.redirects.length, 0);
        assert.equal(page.timers.size, 0);
        await page.submit();
        assert.equal(page.calls.length, 2);
    });
}
