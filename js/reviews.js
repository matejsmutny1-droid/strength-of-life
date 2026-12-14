import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../klientsky-portal/supabase-config.js';
import { manualReviewSnapshot } from './reviews-data.js?v=20261214-1';

export function googleURL(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && ['google.com', 'www.google.com', 'maps.google.com', 'maps.app.goo.gl'].includes(url.hostname) ? url.href : null;
    } catch { return null; }
}

function avatarURL(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && (url.hostname.endsWith('.googleusercontent.com') || url.hostname.endsWith('.ggpht.com')) ? url.href : null;
    } catch { return null; }
}

export function normalizeReviews(payload, placeId) {
    // Never mix reviews from another business into this site's cards.
    if (!payload || payload.id !== placeId) throw new Error('Review source does not match the business.');
    const count = Number.isInteger(payload.userRatingCount) && payload.userRatingCount > 0 ? payload.userRatingCount : null;
    const rating = Number.isFinite(payload.rating) && payload.rating >= 1 && payload.rating <= 5 && count ? payload.rating : null;
    const reviews = (Array.isArray(payload.reviews) ? payload.reviews : []).slice(0, 5).flatMap((review) => {
        const name = review?.authorAttribution?.displayName;
        const source = googleURL(review?.googleMapsUri);
        if (typeof name !== 'string' || !name.trim() || !source || !Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5) return [];
        return [{
            name: name.trim().slice(0, 160), rating: review.rating, source,
            authorURL: googleURL(review.authorAttribution.uri), avatar: avatarURL(review.authorAttribution.photoUri),
            text: typeof review.text?.text === 'string' ? review.text.text.slice(0, 10000) : '',
            date: typeof review.relativePublishTimeDescription === 'string' ? review.relativePublishTimeDescription.slice(0, 120) : '',
        }];
    });
    return { count, rating, reviews };
}

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function externalLink(url, className, text) {
    const link = element('a', className, text);
    link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    return link;
}

export function renderReviews(snapshot, config) {
    const list = document.getElementById('reviews-list');
    const summary = document.getElementById('reviews-rating');
    const note = document.getElementById('reviews-list-note');
    if (!list || !summary || !note) return;
    list.replaceChildren(); summary.replaceChildren();
    const section = document.getElementById('recenzie');
    if (section) section.hidden = snapshot.reviews.length === 0;
    if (snapshot.rating && snapshot.count) {
        summary.append(element('strong', '', new Intl.NumberFormat('sk-SK', { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(snapshot.rating)),
            externalLink(config.mapsUrl, '', `${snapshot.count} ${snapshot.count === 1 ? 'hodnotenie' : snapshot.count < 5 ? 'hodnotenia' : 'hodnotení'}`));
        const attribution = element('span', 'reviews-google-attribution', 'Google Maps');
        attribution.setAttribute('translate', 'no'); summary.append(attribution);
    }
    summary.hidden = !snapshot.rating;
    for (const [index, review] of snapshot.reviews.entries()) {
        const card = element('article', 'review-card');
        if (index === 0) card.classList.add('review-card-featured');
        const top = element('div', 'review-card-top');
        const quote = element('span', 'review-quote', '“'); quote.setAttribute('aria-hidden', 'true');
        const stars = element('span', 'reviews-stars', '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating));
        stars.setAttribute('aria-label', `${review.rating} z 5 hviezdičiek`); top.append(quote, stars); card.append(top);
        const header = element('div', 'review-card-header');
        if (review.avatar) {
            const image = element('img', 'review-avatar'); image.src = review.avatar; image.alt = review.name;
            image.width = 40; image.height = 40; image.loading = 'lazy'; image.referrerPolicy = 'no-referrer';
            header.append(image);
        } else {
            const initials = review.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('');
            header.append(element('span', 'review-avatar review-avatar-placeholder', initials));
        }
        const author = element('div');
        author.append(review.authorURL ? externalLink(review.authorURL, 'review-author', review.name) : element('span', 'review-author', review.name));
        if (review.date) author.append(element('span', 'review-date', review.date));
        header.append(author);
        const body = element(review.text ? 'blockquote' : 'p', 'review-body', review.text ? `${review.excerpt ? '…' : ''}${review.text}${review.excerpt ? '…' : ''}` : 'Hodnotenie bez textového komentára.');
        card.append(body);
        if (review.text.length > 260) {
            body.classList.add('is-collapsed');
            const expand = element('button', 'review-expand', 'Čítať viac'); expand.type = 'button';
            expand.setAttribute('aria-expanded', 'false');
            expand.addEventListener('click', () => {
                const collapsed = body.classList.toggle('is-collapsed');
                expand.textContent = collapsed ? 'Čítať viac' : 'Zobraziť menej';
                expand.setAttribute('aria-expanded', String(!collapsed));
            });
            card.append(expand);
        }
        if (review.excerpt) card.append(element('p', 'review-excerpt-note', 'Úryvok recenzie'));
        header.append(externalLink(review.source, 'review-original', 'Google Maps ↗')); card.append(header);
        list.append(card);
    }
    list.hidden = snapshot.reviews.length === 0;
    note.hidden = snapshot.reviews.length === 0;
    if (snapshot.checkedAt && config.mode === 'manual') {
        const date = new Intl.DateTimeFormat('sk-SK', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(snapshot.checkedAt));
        note.textContent = `Vybrané recenzie z Google Maps. Skrátené texty sú označené ako úryvky; celé hodnotenia nájdete na profile. Stav celkového hodnotenia k ${date}.`;
    }
    if (section && snapshot.reviews.length && typeof location !== 'undefined' && location.hash === '#recenzie') section.scrollIntoView({ block: 'start' });
}

export async function initializeReviews() {
    if (!document.getElementById('reviews-list')) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
        const response = await fetch(new URL('../data/google-reviews.json', import.meta.url), { cache: 'no-store', signal: controller.signal });
        if (!response.ok) return;
        const config = await response.json();
        if (config.mode === 'manual') {
            const seedResponse = await fetch(new URL('../data/reviews-manual.json', import.meta.url), { cache: 'no-store', signal: controller.signal });
            if (!seedResponse.ok) return;
            const seed = await seedResponse.json();
            let rows = [];
            try {
                const url = new URL(`${SUPABASE_URL}/rest/v1/site_content`);
                url.searchParams.set('select', 'key,value'); url.searchParams.set('key', 'like.reviews.%');
                const stored = await fetch(url, { headers: { apikey: SUPABASE_PUBLISHABLE_KEY }, cache: 'no-store', signal: controller.signal });
                if (stored.ok) rows = await stored.json();
            } catch { /* The verified initial selection remains available during an outage. */ }
            renderReviews(manualReviewSnapshot(seed, rows), config);
            return;
        }
        // Enabling the data connection is an explicit deployment step after
        // credentials, quota, Google attribution and public terms are configured.
        if (!config.endpoint) return;
        const endpoint = new URL(config.endpoint);
        if (endpoint.origin !== SUPABASE_URL || endpoint.pathname !== '/functions/v1/google-reviews') return;
        const result = await fetch(endpoint, { headers: { apikey: SUPABASE_PUBLISHABLE_KEY }, cache: 'no-store', signal: controller.signal });
        if (!result.ok) return;
        renderReviews(normalizeReviews(await result.json(), config.placeId), config);
    } catch {
        // Keep the entire section hidden when no valid source can be displayed.
    } finally { clearTimeout(timer); }
}

if (typeof document !== 'undefined') initializeReviews();
