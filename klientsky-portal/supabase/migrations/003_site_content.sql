begin;
create table public.site_content (
    key text primary key check (key ~ '^[a-z][a-z0-9_.-]{2,100}$'),
    value text not null check (char_length(value) <= 6000),
    updated_at timestamptz not null default clock_timestamp()
);
alter table public.site_content enable row level security;
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon;
grant select, insert, update, delete on public.site_content to authenticated;
create policy "visitors read website text" on public.site_content for select to anon using (true);
create policy "signed-in users read website text" on public.site_content for select to authenticated using (true);
create policy "trainer manages website text" on public.site_content for all to authenticated
    using ((select private.is_trainer())) with check ((select private.is_trainer()));

create function public.save_site_content(p_changes jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare
    change jsonb;
    content_key text;
    current_stamp timestamptz;
begin
    if not (select private.is_trainer()) then
        raise exception 'Only the trainer may change website content' using errcode = '42501';
    end if;
    if jsonb_typeof(p_changes) <> 'array' or jsonb_array_length(p_changes) > 200 then
        raise exception 'Invalid changes' using errcode = '22023';
    end if;
    for change in select value from jsonb_array_elements(p_changes) order by value->>'key' loop
        content_key := change->>'key';
        if content_key is null or content_key !~ '^[a-z][a-z0-9_.-]{2,100}$' then
            raise exception 'Invalid content key' using errcode = '22023';
        end if;
        select updated_at into current_stamp from public.site_content where key = content_key for update;
        if current_stamp is distinct from (change->>'expected_updated_at')::timestamptz then
            raise exception 'Content changed in another session' using errcode = '40001';
        end if;
        if change->'value' = 'null'::jsonb then
            delete from public.site_content where key = content_key;
        elsif jsonb_typeof(change->'value') = 'string' then
            insert into public.site_content(key, value) values(content_key, change->>'value')
            on conflict(key) do update set value = excluded.value, updated_at = clock_timestamp();
        else
            raise exception 'Invalid content value' using errcode = '22023';
        end if;
    end loop;
end;
$$;
revoke all on function public.save_site_content(jsonb) from public, anon;
grant execute on function public.save_site_content(jsonb) to authenticated;
commit;
