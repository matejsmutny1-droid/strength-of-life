import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../klientsky-portal/supabase-config.js';

export { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY };
export const siteBase = new URL('../', import.meta.url);
export const imageBucket = 'site-offer-images';

export function offerURL(slug) {
    const url = new URL('podujatie.html', siteBase);
    url.searchParams.set('ponuka', slug);
    return url.href;
}

export function offerImageURL(path = 'images/hero.avif') {
    if (/^images\/[a-zA-Z0-9._-]+$/.test(path)) return new URL(path, siteBase).href;
    if (/^[a-f0-9-]+\.(jpg|png|webp)$/.test(path)) {
        return `${SUPABASE_URL}/storage/v1/object/public/${imageBucket}/${path}`;
    }
    return new URL('images/hero.avif', siteBase).href;
}

export function slugify(value) {
    return String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100).replace(/-$/, '');
}

export function validateOffer(values) {
    const limits = { title: 160, slug: 100, summary: 300, description: 6000, schedule: 2000, price: 80, audience: 100, location: 250 };
    const result = {};
    for (const [key, max] of Object.entries(limits)) {
        result[key] = String(values[key] || '').trim();
        if (result[key].length > max) throw new Error('Niektoré pole je príliš dlhé. Skráťte text a skúste to znova.');
    }
    if (result.title.length < 3) throw new Error('Doplňte názov ponuky (aspoň 3 znaky).');
    if (result.summary.length < 10) throw new Error('Doplňte krátky popis (aspoň 10 znakov).');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(result.slug) || result.slug.length < 3) {
        throw new Error('Adresa ponuky musí mať aspoň 3 znaky: malé písmená bez diakritiky, čísla a pomlčky.');
    }
    return result;
}

export async function readPublishedOffers(slug = null) {
    const url = new URL(`${SUPABASE_URL}/rest/v1/site_offers`);
    url.searchParams.set('select', 'slug,title,summary,description,schedule,price,audience,location,image_path');
    url.searchParams.set('is_published', 'eq.true');
    url.searchParams.set('order', 'sort_order.asc,created_at.desc');
    url.searchParams.set('limit', '100');
    if (slug) {
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 100) return [];
        url.searchParams.set('slug', `eq.${slug}`);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
        const response = await fetch(url, { headers: { apikey: SUPABASE_PUBLISHABLE_KEY }, cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Ponuky sa nepodarilo načítať.');
        return await response.json();
    } finally {
        clearTimeout(timer);
    }
}

export async function readOfferPreview(slug) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug || '') || slug.length > 100) return [];
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    const { data: session } = await client.auth.getSession();
    if (!session.session?.user) return [];
    // RLS permits draft reads only for trainers, even when this URL is shared.
    const { data, error } = await client.from('site_offers')
        .select('slug,title,summary,description,schedule,price,audience,location,image_path,is_published')
        .eq('slug', slug).maybeSingle();
    if (error) throw new Error('Náhľad ponuky sa nepodarilo načítať.');
    return data ? [data] : [];
}
