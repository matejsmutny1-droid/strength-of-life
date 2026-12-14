import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, offerURL, offerImageURL, slugify, validateOffer, imageBucket } from '../js/offers-data.js?v=20261129-4';
import { initContentEditor } from './content-editor.js?v=20261129-5';
import { initReviewsEditor } from './reviews-editor.js?v=20261214-1';

const authScreen = document.getElementById('auth-screen');
const loginForm = document.getElementById('admin-login');
const workspace = document.getElementById('admin-workspace');
const dialog = document.getElementById('offer-editor');
const form = document.getElementById('offer-form');
const fields = form.elements;
let client;
let user;
let offers = [];
let editing = null;
let working = false;
let dirty = false;
let objectURL;
let authVersion = 0;
let contentEditor;
let contentOwner;
let reviewsEditor;

function message(id, value, error = false) {
    const target = document.getElementById(id);
    target.textContent = value;
    target.classList.toggle('error', error);
}

function setWorking(value) {
    working = value;
    form.querySelectorAll('button,input,textarea').forEach((field) => { field.disabled = value; });
}

function showLogin(text = '') {
    authScreen.hidden = false;
    workspace.hidden = true;
    loginForm.hidden = false;
    message('auth-message', text, Boolean(text));
}

function closeEditor() {
    if (working) return;
    if (dirty && !window.confirm('Zahodiť neuložené zmeny tejto ponuky?')) return;
    dialog.close();
    dirty = false;
    if (objectURL) { URL.revokeObjectURL(objectURL); objectURL = null; }
}

function previewImage(path) {
    document.getElementById('image-preview').src = offerImageURL(path);
}

function openEditor(offer = null, duplicate = false) {
    form.reset();
    editing = duplicate ? null : offer;
    const defaults = { title: '', slug: '', summary: '', description: '', schedule: '', price: '', audience: '', location: 'Fullova 1, Rajec' };
    for (const key of Object.keys(defaults)) fields.namedItem(key).value = offer?.[key] || defaults[key];
    if (duplicate) {
        fields.namedItem('title').value = `${offer.title} – kópia`.slice(0, 160);
        fields.namedItem('slug').value = `${offer.slug.slice(0, 80)}-kopia-${crypto.randomUUID().slice(0, 8)}`;
    }
    form.dataset.imagePath = offer?.image_path || 'images/hero.avif';
    previewImage(form.dataset.imagePath);
    document.getElementById('editor-title').textContent = editing ? 'Upraviť ponuku' : duplicate ? 'Kópia ponuky' : 'Nová ponuka';
    document.getElementById('editor-state').textContent = editing?.is_published
        ? 'Táto ponuka je zverejnená. Uložené zmeny sa prejavia na webe.'
        : 'Ponuka sa uloží ako skrytý koncept. Na web ju pridáte tlačidlom Zverejniť.';
    document.getElementById('save-offer').textContent = editing ? 'Uložiť zmeny' : 'Uložiť koncept';
    document.getElementById('template-row').hidden = Boolean(offer);
    message('editor-status', '');
    dirty = false;
    dialog.showModal();
}

function actionButton(text, action, id, primary = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `button ${primary ? 'primary' : 'secondary'}`;
    button.textContent = text;
    button.dataset.action = action;
    button.dataset.id = id;
    return button;
}

function renderOffers() {
    const list = document.getElementById('offer-list');
    list.replaceChildren();
    document.getElementById('offer-count').textContent = `${offers.filter((offer) => offer.is_published).length} zverejnených · ${offers.filter((offer) => !offer.is_published).length} skrytých`;
    if (!offers.length) {
        const empty = document.createElement('p');
        empty.className = 'empty-state';
        empty.textContent = 'Zatiaľ nemáte žiadne sezónne ponuky. Pridajte prvú alebo začnite zo vzoru.';
        list.append(empty);
    }
    offers.forEach((offer) => {
        const card = document.createElement('article');
        card.className = 'offer-card';
        const image = document.createElement('img');
        image.src = offerImageURL(offer.image_path);
        image.alt = '';
        const content = document.createElement('div');
        const badge = document.createElement('span');
        badge.className = `badge ${offer.is_published ? 'published' : ''}`;
        badge.textContent = offer.is_published ? 'ZVEREJNENÉ' : 'SKRYTÉ';
        const title = document.createElement('h3');
        title.textContent = offer.title;
        const summary = document.createElement('p');
        summary.textContent = offer.summary;
        const actions = document.createElement('div');
        actions.className = 'card-actions';
        actions.append(actionButton('Upraviť', 'edit', offer.id), actionButton(offer.is_published ? 'Skryť' : 'Zverejniť', 'toggle', offer.id, !offer.is_published), actionButton('Duplikovať', 'duplicate', offer.id));
        const link = document.createElement('a');
        const preview = new URL(offerURL(offer.slug));
        if (!offer.is_published) preview.searchParams.set('nahlad', '1');
        link.href = preview.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.className = 'button secondary';
        link.textContent = offer.is_published ? 'Pozrieť na webe ↗' : 'Pozrieť koncept ↗';
        actions.append(link);
        content.append(badge, title, summary, actions);
        card.append(image, content);
        list.append(card);
    });
}

async function loadOffers() {
    const { data, error } = await client.from('site_offers').select('*').order('sort_order').order('created_at', { ascending: false });
    if (error) {
        message('workspace-status', 'Ponuky sa nepodarilo načítať. Obnovte stránku alebo skontrolujte pripojenie.', true);
        return false;
    }
    offers = data;
    renderOffers();
    return true;
}

async function enterAdmin(session) {
    const version = ++authVersion;
    if (!session?.user) {
        user = null;
        dirty = false;
        if (dialog.open) dialog.close();
        reviewsEditor?.discard();
        loginForm.reset();
        showLogin();
        return;
    }
    message('auth-message', 'Overujem oprávnenie…');
    try {
        const { data, error } = await client.from('profiles').select('role').eq('id', session.user.id).single();
        if (version !== authVersion) return;
        if (error || data?.role !== 'trainer') {
            user = null;
            showLogin('Tento účet nemá oprávnenie spravovať web. Použite trénerov účet z klientského portálu.');
            return;
        }
        user = session.user;
        authScreen.hidden = true;
        workspace.hidden = false;
        await loadOffers();
        if (!contentEditor || contentOwner !== user.id) {
            try { contentEditor = await initContentEditor(client); contentOwner = user.id; }
            catch (error) { message('content-status', error.message, true); }
        }
        try {
            if (!reviewsEditor) reviewsEditor = await initReviewsEditor(client);
            else await reviewsEditor.reload();
        } catch (error) { message('reviews-status', error.message, true); }
    } catch (error) {
        if (version === authVersion) showLogin('Overenie prístupu sa nepodarilo. Skontrolujte pripojenie a skúste to znova.');
    }
}

async function saveOffer(event) {
    event.preventDefault();
    if (working || !user || !form.reportValidity()) return;
    message('editor-status', 'Ukladám…');
    let uploadedPath;
    try {
        const values = validateOffer(Object.fromEntries(new FormData(form)));
        const file = fields.namedItem('image').files[0];
        let imagePath = form.dataset.imagePath;
        setWorking(true);
        if (file) {
            const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type];
            if (!extension || file.size > 5 * 1024 * 1024) throw new Error('Vyberte JPG, PNG alebo WebP do 5 MB.');
            uploadedPath = `${crypto.randomUUID()}.${extension}`;
            const { error } = await client.storage.from(imageBucket).upload(uploadedPath, file, { contentType: file.type, upsert: false });
            if (error) throw new Error('Fotografiu sa nepodarilo nahrať. Skúste to znova.');
            imagePath = uploadedPath;
        }
        let query;
        if (editing) {
            query = client.from('site_offers').update({ ...values, image_path: imagePath }).eq('id', editing.id).eq('updated_at', editing.updated_at).select('id');
        } else {
            query = client.from('site_offers').insert({ ...values, image_path: imagePath, is_published: false, created_by: user.id }).select('id');
        }
        const { data, error } = await query;
        if (error) {
            if (error.code === '23505') throw new Error('Táto adresa už existuje. Zmeňte pole Adresa ponuky.');
            throw new Error('Ponuku sa nepodarilo uložiť. Skontrolujte pripojenie a skúste to znova.');
        }
        if (!data?.length) throw new Error('Ponuku medzitým zmenil iný prihlásený používateľ. Obnovte zoznam a otvorte ju znova.');
        uploadedPath = null;
        setWorking(false);
        dirty = false;
        closeEditor();
        if (await loadOffers()) message('workspace-status', editing?.is_published ? 'Zmeny sú uložené a zobrazené na webe.' : 'Ponuka je uložená. Na web ju pridáte tlačidlom Zverejniť.');
    } catch (error) {
        if (uploadedPath) await client.storage.from(imageBucket).remove([uploadedPath]);
        message('editor-status', error.message || 'Uloženie sa nepodarilo. Skúste to znova.', true);
        document.getElementById('editor-status').focus();
        setWorking(false);
    }
}

async function toggleOffer(offer, button) {
    button.disabled = true;
    message('workspace-status', 'Ukladám…');
    try {
        const { data, error } = await client.from('site_offers').update({ is_published: !offer.is_published }).eq('id', offer.id).eq('updated_at', offer.updated_at).select('id');
        if (error || !data?.length) throw new Error('Stav sa nepodarilo zmeniť alebo sa ponuka medzičasom upravila. Obnovte stránku a skúste to znova.');
        if (await loadOffers()) message('workspace-status', offer.is_published ? 'Ponuka je skrytá. Zostáva uložená pre ďalšie použitie.' : 'Ponuka je zverejnená na úvodnej stránke aj medzi službami.');
    } catch (error) {
        message('workspace-status', error.message || 'Zmena sa nepodarila. Skúste to znova.', true);
        button.disabled = false;
    }
}

document.getElementById('new-offer').addEventListener('click', () => openEditor());
document.querySelectorAll('[data-close-editor]').forEach((button) => button.addEventListener('click', closeEditor));
dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeEditor(); });
window.addEventListener('beforeunload', (event) => { if (dirty || working || contentEditor?.dirty) { event.preventDefault(); event.returnValue = ''; } });
document.querySelectorAll('[data-admin-pane]').forEach((button) => button.addEventListener('click', () => {
    for (const pane of ['offers', 'content', 'reviews']) document.getElementById(`${pane}-pane`).hidden = button.dataset.adminPane !== pane;
    document.querySelectorAll('[data-admin-pane]').forEach((tab) => tab.classList.toggle('active', tab === button));
}));
form.addEventListener('input', () => { dirty = true; });
fields.namedItem('title').addEventListener('input', () => {
    if (!editing && !fields.namedItem('slug').dataset.manual) fields.namedItem('slug').value = slugify(fields.namedItem('title').value);
});
fields.namedItem('slug').addEventListener('input', () => { fields.namedItem('slug').dataset.manual = 'true'; });
dialog.addEventListener('close', () => { delete fields.namedItem('slug').dataset.manual; });
fields.namedItem('image').addEventListener('change', () => {
    const file = fields.namedItem('image').files[0];
    if (!file) return previewImage(form.dataset.imagePath);
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = URL.createObjectURL(file);
    document.getElementById('image-preview').src = objectURL;
    dirty = true;
});
form.addEventListener('submit', saveOffer);
document.getElementById('offer-list').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    const offer = offers.find((entry) => entry.id === button?.dataset.id);
    if (!button || !offer) return;
    if (button.dataset.action === 'edit') openEditor(offer);
    if (button.dataset.action === 'duplicate') openEditor(offer, true);
    if (button.dataset.action === 'toggle') toggleOffer(offer, button);
});
document.querySelectorAll('[data-template]').forEach((button) => button.addEventListener('click', () => {
    const camp = button.dataset.template === 'camp';
    fields.namedItem('title').value = camp ? 'Letný športový kemp' : 'Zimná športová príprava';
    fields.namedItem('slug').value = slugify(fields.namedItem('title').value);
    fields.namedItem('summary').value = camp ? 'Pohyb, športové hry a všestranný rozvoj detí v Rajci.' : 'Pravidelný pohyb a športová príprava počas zimnej sezóny v Rajci.';
    form.dataset.imagePath = camp ? 'images/services5.jpg' : 'images/services2.jpg';
    previewImage(form.dataset.imagePath);
    dirty = true;
}));

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = loginForm.querySelector('button');
    button.disabled = true;
    message('auth-message', 'Prihlasujem…');
    try {
        const { error } = await client.auth.signInWithPassword({ email: loginForm.elements.email.value.trim(), password: loginForm.elements.password.value });
        if (error) message('auth-message', 'Prihlásenie sa nepodarilo. Skontrolujte e-mail a heslo.', true);
    } catch (error) {
        message('auth-message', 'Prihlásenie sa nepodarilo. Skontrolujte pripojenie.', true);
    } finally { button.disabled = false; }
});
document.getElementById('admin-logout').addEventListener('click', async () => {
    if (working) return;
    if (reviewsEditor?.dirty && !window.confirm('Odhlásiť sa a zahodiť neuložené zmeny recenzie?')) return;
    if (contentEditor?.dirty && !window.confirm('Odhlásiť sa a zahodiť neuložené texty?')) return;
    contentEditor?.discard();
    reviewsEditor?.discard();
    const { error } = await client.auth.signOut();
    if (error) message('workspace-status', 'Odhlásenie sa nepodarilo. Skúste to znova.', true);
});

try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    client.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setTimeout(() => enterAdmin(session), 0);
    });
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    await enterAdmin(data.session);
} catch (error) {
    showLogin('Správu webu sa nepodarilo pripojiť. Skontrolujte internet a obnovte stránku.');
    loginForm.hidden = true;
}
