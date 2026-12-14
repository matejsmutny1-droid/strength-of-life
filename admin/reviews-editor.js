import { manualReviewEntries, validateManualReview, validateManualSummary, REVIEW_PREFIX, REVIEW_SUMMARY_KEY } from '../js/reviews-data.js?v=20261214-1';

export async function initReviewsEditor(client) {
    const list = document.getElementById('admin-review-list');
    const dialog = document.getElementById('review-editor');
    const form = document.getElementById('review-form');
    const summaryForm = document.getElementById('review-summary-form');
    const status = document.getElementById('reviews-status');
    const editorStatus = document.getElementById('review-editor-status');
    const response = await fetch(new URL('../data/reviews-manual.json', import.meta.url), { cache: 'no-store' });
    if (!response.ok) throw new Error('Základné recenzie sa nepodarilo načítať.');
    const seed = await response.json();
    let rows = [], entries = [], editing = null, dirty = false, busy = false, summaryDirty = false;
    function message(target, text, error = false) { target.textContent = text; target.classList.toggle('error', error); }
    function setBusy(value) {
        busy = value;
        document.getElementById('reviews-pane').querySelectorAll('button,input,textarea,select').forEach(input => { input.disabled = value; });
        form.querySelectorAll('button,input,textarea,select').forEach(input => { input.disabled = value; });
    }
    function render() {
        list.replaceChildren();
        for (const entry of entries) {
            const item = document.createElement('article'); item.className = 'admin-review-card';
            const title = document.createElement('h3'); title.textContent = entry.value.author;
            const meta = document.createElement('p'); meta.className = 'muted'; meta.textContent = `${entry.value.rating}/5 · ${entry.value.published ? 'Zverejnené' : 'Skryté'} · poradie ${entry.value.order}`;
            const text = document.createElement('p'); text.className = 'admin-review-text'; text.textContent = entry.value.text || 'Hodnotenie bez textu';
            const actions = document.createElement('div'); actions.className = 'card-actions';
            for (const [label, action] of [['Upraviť', 'edit'], [entry.value.published ? 'Skryť' : 'Zverejniť', 'toggle']]) {
                const button = document.createElement('button'); button.type = 'button'; button.className = 'button secondary'; button.textContent = label; button.dataset.reviewAction = action; button.dataset.key = entry.key; actions.append(button);
            }
            const link = document.createElement('a'); link.href = entry.value.source; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.className = 'button secondary'; link.textContent = 'Originál na Google ↗'; actions.append(link);
            item.append(title, meta, text, actions); list.append(item);
        }
        if (!entries.length) { const empty = document.createElement('p'); empty.textContent = 'Zatiaľ nie sú pridané recenzie.'; list.append(empty); }
    }
    function summary() {
        const stored = rows.find(row => row.key === REVIEW_SUMMARY_KEY);
        try { return validateManualSummary(stored ? JSON.parse(stored.value) : seed.summary); }
        catch { return { rating: '', count: '', checkedAt: '' }; }
    }
    async function reload() {
        const { data, error } = await client.from('site_content').select('key,value,updated_at').like('key', 'reviews.%');
        if (error) throw new Error('Recenzie sa nepodarilo načítať. Skúste obnoviť zoznam.');
        rows = data; entries = manualReviewEntries(seed, rows); render();
        const current = summary();
        for (const name of ['rating', 'count', 'checkedAt']) summaryForm.elements.namedItem(name).value = current[name];
        summaryDirty = false;
    }
    async function save(key, value, stamp) {
        const { error } = await client.rpc('save_site_content', { p_changes: [{ key, value: JSON.stringify(value), expected_updated_at: stamp || null }] });
        if (error) throw new Error(error.code === '40001' ? 'Údaje medzitým zmenil iný správca. Obnovte zoznam a otvorte recenziu znova.' : 'Uloženie sa nepodarilo. Skontrolujte prihlásenie a pripojenie.');
    }
    function discard() { dirty = false; if (dialog.open) dialog.close(); }
    function close() {
        if (busy) return;
        if (dirty && !window.confirm('Zahodiť neuložené zmeny recenzie?')) return;
        discard();
    }
    function open(entry = null) {
        if (busy) return;
        editing = entry; form.reset();
        const value = entry?.value || { author: '', rating: 5, text: '', source: 'https://www.google.com/maps?cid=3564099543656549745', date: '', excerpt: false, published: false, order: 100 };
        for (const [key, val] of Object.entries(value)) {
            const field = form.elements.namedItem(key); if (!field) continue;
            if (field.type === 'checkbox') field.checked = val; else field.value = val;
        }
        message(editorStatus, ''); dirty = false; dialog.showModal();
    }
    await reload();
    document.getElementById('new-review').addEventListener('click', () => open());
    document.getElementById('close-review-editor').addEventListener('click', close);
    document.getElementById('cancel-review-editor').addEventListener('click', close);
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    form.addEventListener('input', () => { dirty = true; });
    summaryForm.addEventListener('input', () => { summaryDirty = true; });
    document.getElementById('reload-reviews').addEventListener('click', async () => {
        if (busy || (summaryDirty && !window.confirm('Obnoviť zoznam a zahodiť neuložené celkové hodnotenie?'))) return;
        try { await reload(); message(status, 'Zoznam je obnovený.'); } catch (error) { message(status, error.message, true); }
    });
    list.addEventListener('click', async event => {
        const button = event.target.closest('button[data-review-action]');
        const entry = entries.find(item => item.key === button?.dataset.key);
        if (!entry || busy) return;
        if (button.dataset.reviewAction === 'edit') return open(entry);
        if (summaryDirty && !window.confirm('Zmeniť zverejnenie recenzie a zahodiť neuložené celkové hodnotenie?')) return;
        setBusy(true);
        try {
            await save(entry.key, validateManualReview({ ...entry.value, published: !entry.value.published }), entry.updated_at);
            await reload(); message(status, entry.value.published ? 'Recenzia je skrytá.' : 'Recenzia je zverejnená na webe.');
        } catch (error) { message(status, error.message, true); }
        finally { setBusy(false); }
    });
    form.addEventListener('submit', async event => {
        event.preventDefault(); if (busy || !form.reportValidity()) return;
        try {
            const values = Object.fromEntries(new FormData(form));
            const value = validateManualReview({ ...values, excerpt: form.elements.excerpt.checked, published: form.elements.published.checked });
            if (summaryDirty && !window.confirm('Uložiť recenziu a zahodiť neuložené celkové hodnotenie?')) return;
            setBusy(true); message(editorStatus, 'Ukladám…');
            await save(editing?.key || REVIEW_PREFIX + crypto.randomUUID(), value, editing?.updated_at);
            dirty = false; dialog.close(); await reload(); message(status, 'Recenzia je uložená. Skontrolujte aj celkové hodnotenie Google.');
        } catch (error) { const target = dialog.open ? editorStatus : status; message(target, error.message, true); target.focus(); }
        finally { setBusy(false); }
    });
    summaryForm.addEventListener('submit', async event => {
        event.preventDefault(); if (busy || !summaryForm.reportValidity()) return;
        try {
            const value = validateManualSummary(Object.fromEntries(new FormData(summaryForm)));
            setBusy(true); await save(REVIEW_SUMMARY_KEY, value, rows.find(row => row.key === REVIEW_SUMMARY_KEY)?.updated_at);
            await reload(); message(status, 'Celkové hodnotenie je uložené.');
        } catch (error) { message(status, error.message, true); status.focus(); }
        finally { setBusy(false); }
    });
    return { reload, discard, get dirty() { return dirty || busy || summaryDirty; } };
}
