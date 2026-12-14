import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../klientsky-portal/supabase-config.js';

export function replaceText(target, value) {
    target.replaceChildren();
    String(value).split('\n').forEach((line, index) => {
        if (index) target.append(document.createElement('br'));
        target.append(document.createTextNode(line));
    });
}

function applyContacts(values) {
    const phone = values.get('contact.phone');
    if (phone && /^\+?[\d ()-]{9,30}$/.test(phone)) {
        const number = phone.replace(/[^+\d]/g, '');
        const digits = number.replace(/\D/g, '');
        const whatsapp = digits.startsWith('0') && digits.length === 10 ? '421' + digits.slice(1) : digits;
        document.querySelectorAll('a[href^="tel:"]').forEach((link) => {
            link.href = `tel:${number}`;
            const card = link.querySelector('.info-card-text p');
            if (card) card.textContent = phone;
            else if (!link.classList.contains('footer-btn')) link.textContent = phone;
        });
        document.querySelectorAll('a[href^="https://wa.me/"]').forEach((link) => { link.href = `https://wa.me/${whatsapp}`; });
    }
    const email = values.get('contact.email');
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
            link.href = `mailto:${encodeURIComponent(email)}`;
            (link.querySelector('.info-card-text p') || link).textContent = email;
        });
    }
    document.querySelectorAll('a[href^="https://www.instagram.com/"]').forEach((link) => {
        const personal = link.dataset.instagram === 'personal';
        const instagram = values.get(personal ? 'contact.personal_instagram' : 'contact.instagram')?.replace(/^@/, '');
        if (!instagram || !/^[A-Za-z0-9._]{1,30}$/.test(instagram)) return;
        link.href = `https://www.instagram.com/${instagram}/`;
        const card = link.querySelector('.info-card-text p');
        if (card) card.textContent = '@' + instagram;
        else link.textContent = `${personal ? 'Osobný IG' : 'IG'}: @${instagram}`;
    });
    const address = values.get('contact.address');
    if (address) {
        document.querySelectorAll('[data-contact-address], .footer-contact > p').forEach((target) => replaceText(target, address));
        const query = encodeURIComponent(address.replace(/\n/g, ', '));
        const map = document.getElementById('contact-map');
        if (map) map.dataset.src = `https://maps.google.com/maps?q=${query}&z=15&output=embed`;
        const navigation = document.querySelector('#map-placeholder a');
        if (navigation) navigation.href = `https://www.google.com/maps/search/?api=1&query=${query}`;
    }
}

export function syncStructuredData(values) {
    const script = document.getElementById('site-structured-data');
    if (!script) return;
    try {
        const data = JSON.parse(script.textContent);
        for (const node of data['@graph'] || []) {
            if (node['@id']?.endsWith('#webpage')) {
                node.name = document.title;
                node.description = document.querySelector('meta[name="description"]')?.content || node.description;
            }
            if (node['@id']?.endsWith('#miroslav-hajek')) {
                const personal = values.get('contact.personal_instagram')?.replace(/^@/, '');
                if (personal && /^[A-Za-z0-9._]{1,30}$/.test(personal)) node.sameAs = [`https://www.instagram.com/${personal}/`];
            }
            if (!node['@id']?.endsWith('#business')) continue;
            const phone = values.get('contact.phone');
            const email = values.get('contact.email');
            const instagram = values.get('contact.instagram')?.replace(/^@/, '');
            if (phone && /^\+?[\d ()-]{9,30}$/.test(phone)) node.telephone = phone.replace(/[^+\d]/g, '');
            if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) node.email = email;
            if (instagram && /^[A-Za-z0-9._]{1,30}$/.test(instagram)) node.sameAs = [`https://www.instagram.com/${instagram}/`];
            const address = values.get('contact.address');
            if (address && address.trim() !== 'Fullova 1\nRajec, Slovensko') {
                const parts = address.split(/\n|,/).map((part) => part.trim()).filter(Boolean);
                node.address = { '@type': 'PostalAddress', streetAddress: parts[0] };
                const city = parts[1]?.match(/^(?:(\d{3}\s?\d{2})\s+)?(.+)$/);
                if (city) {
                    node.address.addressLocality = city[2];
                    if (city[1]) node.address.postalCode = city[1];
                }
                if (parts.some((part) => /^(Slovensko|SK)$/i.test(part))) node.address.addressCountry = 'SK';
                // A changed address must not retain the old location's verified coordinates.
                delete node.geo;
                delete node.hasMap;
            }
        }
        const service = data['@graph']?.find((node) => node['@type'] === 'Service');
        const summary = document.querySelector('.service-description');
        if (service && summary) service.description = summary.textContent.trim().replace(/\s+/g, ' ');
        script.textContent = JSON.stringify(data);
    } catch (error) {
        // A metadata error must never interrupt public content or contact updates.
    }
}

export function applyContent(rows) {
    const values = new Map(rows.map((row) => [row.key, row.value]));
    document.querySelectorAll('[data-content-key]').forEach((target) => {
        const key = target.dataset.contentKey;
        if (!values.has(key)) return;
        const value = values.get(key);
        if (target.tagName === 'META') {
            target.content = value;
            const description = document.querySelector('meta[property="og:description"]');
            if (description) description.content = value;
        } else {
            replaceText(target, value);
            if (target.tagName === 'TITLE') {
                const title = document.querySelector('meta[property="og:title"]');
                if (title) title.content = value;
            }
            if (target.hasAttribute('data-content-option')) {
                const input = target.closest('label')?.querySelector('input[type="checkbox"]');
                if (input) input.value = value;
            }
        }
    });
    applyContacts(values);
    syncStructuredData(values);
}

if (typeof document !== 'undefined' && !location.pathname.includes('/admin/')) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/site_content?select=key,value`, {
            headers: { apikey: SUPABASE_PUBLISHABLE_KEY }, cache: 'no-store', signal: controller.signal,
        });
        if (response.ok) applyContent(await response.json());
    } catch (error) {
        // The original static page stays readable when the service is unavailable.
    } finally { clearTimeout(timer); }
}
