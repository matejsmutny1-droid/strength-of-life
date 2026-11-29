-- All changes are inside a rolled-back transaction and use an unused QA key.
begin;
set local role anon;
do $$ begin
    begin
        perform public.save_site_content('[{"key":"qa.heading","value":"visitor edit"}]');
        raise exception 'FAIL: visitor can edit content';
    exception when insufficient_privilege then null; end;
end; $$;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
set local role authenticated;
do $$ begin
    begin
        perform public.save_site_content('[{"key":"qa.heading","value":"client edit"}]');
        raise exception 'FAIL: non-trainer can edit content';
    exception when insufficient_privilege then null; end;
end; $$;
reset role;
select set_config('request.jwt.claims', json_build_object('sub',
    (select id from public.profiles where role = 'trainer' order by created_at limit 1), 'role', 'authenticated')::text, true);
set local role authenticated;
select public.save_site_content('[{"key":"qa.heading","value":"Trainer saved text","expected_updated_at":null}]');
do $$ begin
    begin
        perform public.save_site_content('[{"key":"qa.heading","value":"stale overwrite","expected_updated_at":null}]');
        raise exception 'FAIL: stale edit overwrote saved text';
    exception when serialization_failure then null; end;
end; $$;
reset role;
set local role anon;
do $$ begin
    if not exists (select 1 from public.site_content where key = 'qa.heading' and value = 'Trainer saved text') then
        raise exception 'FAIL: visitor cannot read saved text';
    end if;
end; $$;
reset role;
set local role authenticated;
select public.save_site_content(json_build_array(json_build_object('key','qa.heading','value',null,
    'expected_updated_at',(select updated_at from public.site_content where key='qa.heading')))::jsonb);
do $$ begin
    if exists (select 1 from public.site_content where key = 'qa.heading') then raise exception 'FAIL: reset did not remove override'; end if;
end; $$;
rollback;
select 'PASS: content writes restricted to trainers; public reads, stale-edit protection and reset verified; all changes rolled back' as result;
