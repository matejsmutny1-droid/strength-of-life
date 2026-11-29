import { readPublishedOffers, readOfferPreview, offerURL, offerImageURL } from './offers-data.js?v=20261129-4';

function serviceCard(offer) {
    const card = document.createElement('a');
    card.className = 'service-card';
    card.href = offerURL(offer.slug);
    const image = document.createElement('img');
    image.src = offerImageURL(offer.image_path);
    image.alt = '';
    image.loading = 'lazy';
    const title = document.createElement('h3');
    title.textContent = offer.title;
    const summary = document.createElement('p');
    summary.textContent = offer.summary;
    card.append(image, title, summary);
    return card;
}

function homeRow(offer, index) {
    const card = document.createElement('a');
    card.className = 'service-item';
    card.href = offerURL(offer.slug);
    card.innerHTML = '<span class="service-num"></span><div class="service-info"><h3></h3><p></p></div><div class="service-action"><span class="service-btn-text">Detail ponuky</span><span class="service-arrow">→</span></div>';
    card.querySelector('.service-num').textContent = String(index + 6).padStart(2, '0');
    card.querySelector('h3').textContent = offer.title;
    card.querySelector('p').textContent = offer.summary;
    return card;
}

const listing = document.querySelector('[data-offers-list]');
if (listing) {
    try {
        const offers = await readPublishedOffers();
        offers.forEach((offer, index) => listing.append(listing.dataset.offersList === 'home' ? homeRow(offer, index) : serviceCard(offer)));
    } catch (error) {
        // Core services stay available if the optional seasonal list cannot load.
        console.warn('Sezónne ponuky sa nepodarilo načítať.');
    }
}

const detail = document.querySelector('[data-offer-detail]');
if (detail) {
    const unavailable = document.getElementById('offer-unavailable');
    const loading = document.getElementById('offer-loading');
    try {
        const parameters = new URLSearchParams(location.search);
        const slug = parameters.get('ponuka');
        const [offer] = slug ? await (parameters.get('nahlad') === '1' ? readOfferPreview(slug) : readPublishedOffers(slug)) : [];
        if (!offer) {
            unavailable.hidden = false;
        } else {
            document.title = `${offer.title} | StrengthofLife`;
            detail.querySelector('h1').textContent = offer.title;
            detail.querySelector('[data-offer-summary]').textContent = offer.summary;
            detail.querySelector('img').src = offerImageURL(offer.image_path);
            detail.querySelector('img').alt = offer.title;
            for (const field of ['description', 'schedule', 'price', 'audience', 'location']) {
                const target = detail.querySelector(`[data-offer-${field}]`);
                target.textContent = offer[field] || '';
                target.closest('[data-optional]')?.toggleAttribute('hidden', !offer[field]);
            }
            const contact = new URL('contact.html', location.href);
            contact.searchParams.set('ponuka', offer.title);
            detail.querySelector('[data-offer-contact]').href = contact.href;
            const canonical = new URL('https://strengthoflife.sk/podujatie.html');
            canonical.searchParams.set('ponuka', offer.slug);
            document.querySelector('link[rel="canonical"]').href = canonical.href;
            document.querySelector('meta[name="description"]').content = offer.summary;
            document.getElementById('offer-preview').hidden = offer.is_published !== false;
            detail.hidden = false;
        }
    } catch (error) {
        unavailable.hidden = false;
        unavailable.querySelector('p').textContent = 'Ponuku sa teraz nepodarilo načítať. Skúste stránku obnoviť alebo nás kontaktujte.';
    } finally {
        loading.hidden = true;
    }
}
