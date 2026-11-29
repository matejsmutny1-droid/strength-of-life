-- Seasonal website offers. Reuses the existing trainer role and login.
begin;

create table public.site_offers (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 100),
    title text not null check (char_length(title) between 3 and 160),
    summary text not null check (char_length(summary) between 10 and 300),
    description text not null default '' check (char_length(description) <= 6000),
    schedule text not null default '' check (char_length(schedule) <= 2000),
    price text not null default '' check (char_length(price) <= 80),
    audience text not null default '' check (char_length(audience) <= 100),
    location text not null default 'Fullova 1, Rajec' check (char_length(location) <= 250),
    image_path text not null default 'images/hero.avif'
        check (image_path ~ '^images/[a-zA-Z0-9._-]+$' or image_path ~ '^[a-f0-9-]+\.(jpg|png|webp)$'),
    is_published boolean not null default false,
    sort_order integer not null default 0,
    created_by uuid references public.profiles(id) on delete set null default auth.uid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index site_offers_published_order_idx on public.site_offers (sort_order, created_at desc) where is_published;
alter table public.site_offers enable row level security;
revoke all on public.site_offers from anon, authenticated;
grant select on public.site_offers to anon;
grant select, insert, update on public.site_offers to authenticated;

create policy "visitors read published offers"
    on public.site_offers for select to anon using (is_published);
create policy "users read published offers or trainer drafts"
    on public.site_offers for select to authenticated
    using (is_published or (select private.is_trainer()));
create policy "trainer creates offers"
    on public.site_offers for insert to authenticated
    with check ((select private.is_trainer()) and created_by = (select auth.uid()));
create policy "trainer updates offers"
    on public.site_offers for update to authenticated
    using ((select private.is_trainer())) with check ((select private.is_trainer()));

create function private.stamp_site_offer()
returns trigger language plpgsql set search_path = '' as $$
begin
    new.updated_at = now();
    return new;
end;
$$;
revoke all on function private.stamp_site_offer() from public, anon, authenticated;
create trigger site_offer_updated before update on public.site_offers
    for each row execute function private.stamp_site_offer();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-offer-images', 'site-offer-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "trainer uploads offer images" on storage.objects for insert to authenticated
    with check (bucket_id = 'site-offer-images' and (select private.is_trainer()));
create policy "trainer reads offer images" on storage.objects for select to authenticated
    using (bucket_id = 'site-offer-images' and (select private.is_trainer()));
create policy "trainer removes unused offer images" on storage.objects for delete to authenticated
    using (bucket_id = 'site-offer-images' and (select private.is_trainer()));

-- Preserve the existing camp as a hidden, editable offer. No dates are invented.
insert into public.site_offers (slug, title, summary, description, schedule, price, audience, image_path)
values (
    'letny-kemp', 'Letný športový kemp 2026: Všestranný Makač',
    '5 dní plných atletiky, cyklistiky a gymnastiky. Pohyb, hry a všestranný rozvoj detí v Rajci.',
    E'Kemp je zameraný na komplexný rozvoj dieťaťa: atletiku, cyklistiku, gymnastiku a tímového ducha. Kapacita je najviac 15 detí.\n\nDenne od 8:00 do 15:00, podľa dohody je možné prísť už od 7:00. V cene je odborný dozor, pitný režim a drobné občerstvenie. Obed si deti prinášajú vlastný.\n\nMladší: 5–9 rokov. Starší: 10–15 rokov.',
    E'20.7. – 24.7. 2026: mladší, plne obsadené\n27.7. – 31.7. 2026: starší\n10.8. – 14.8. 2026: mladší\n17.8. – 21.8. 2026: starší',
    '85 €', 'Deti 5–15 rokov', 'images/services5.jpg'
);
commit;
