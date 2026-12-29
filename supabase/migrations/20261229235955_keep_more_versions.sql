-- Only non-stop typing in the same spot is grouped. Everything else leaves its own copy: Claude's changes, a version that was in Shopify, or a change to a different part.
create or replace function private.track_page() returns trigger language plpgsql security definer set search_path = '' as $$
declare a jsonb := private.page_content(old); b jsonb := private.page_content(new); bot boolean := coalesce(auth.role(), 'service_role') = 'service_role'; ch text[]; last public.product_versions;
begin
  if a = b then return new; end if;
  new.rev := old.rev + 1;
  if old.page is not null then
    ch := private.what_changed(a, b); select * into last from public.product_versions where product_id = old.id order by made_at desc limit 1;
    if bot or last.id is null or old.synced_rev = old.rev or last.made_by <> 'you' or last.changed <> ch or last.made_at < now() - interval '2 minutes' then
      insert into public.product_versions (product_id, rev, made_by, changed, data) values (old.id, old.rev, case when bot then 'claude' else 'you' end, ch, a);
      delete from public.product_versions v where v.product_id = old.id and v.id not in (select id from public.product_versions where product_id = old.id order by made_at desc limit 60);
    end if;
  end if;
  return new;
end $$;
