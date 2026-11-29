-- Run as the database owner in SQL Editor after 002_site_offers.sql.
-- All changes, including publication checks, are rolled back.
begin;

set local role anon;
do $$
begin
    if exists (select 1 from public.site_offers where slug = 'letny-kemp') then
        raise exception 'FAIL: visitor can read the hidden camp';
    end if;
    begin
        insert into public.site_offers(slug, title, summary)
        values ('qa-anon-offer', 'QA visitor offer', 'This insert must be denied.');
        raise exception 'FAIL: visitor can insert offers';
    exception when insufficient_privilege then null;
    end;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
set local role authenticated;
do $$
begin
    if exists (select 1 from public.site_offers where slug = 'letny-kemp') then
        raise exception 'FAIL: non-trainer can read the hidden camp';
    end if;
    begin
        insert into public.site_offers(slug, title, summary)
        values ('qa-client-offer', 'QA client offer', 'This insert must be denied.');
        raise exception 'FAIL: non-trainer can insert offers';
    exception when insufficient_privilege then null;
    end;
end;
$$;

reset role;
select set_config('request.jwt.claims', json_build_object('sub',
    (select id from public.profiles where role = 'trainer' order by created_at limit 1),
    'role', 'authenticated')::text, true);
set local role authenticated;
do $$
begin
    if not private.is_trainer() then raise exception 'FAIL: trainer not recognized'; end if;
    if not exists (select 1 from public.site_offers where slug = 'letny-kemp') then
        raise exception 'FAIL: trainer cannot read the hidden camp';
    end if;
    insert into public.site_offers(slug, title, summary)
    values ('qa-trainer-offer', 'QA trainer offer', 'Trainer can save a draft.');
    update public.site_offers set is_published = true where slug = 'letny-kemp';
end;
$$;

reset role;
set local role anon;
do $$ begin
    if not exists (select 1 from public.site_offers where slug = 'letny-kemp') then
        raise exception 'FAIL: published camp is not visible to visitors';
    end if;
end; $$;

reset role;
set local role authenticated;
update public.site_offers set is_published = false where slug = 'letny-kemp';
reset role;
set local role anon;
do $$ begin
    if exists (select 1 from public.site_offers where slug = 'letny-kemp') then
        raise exception 'FAIL: hiding did not revoke visitor access';
    end if;
end; $$;

rollback;
select 'PASS: visitor/client writes blocked; trainer save, publish and hide verified; all test changes rolled back' as result;
