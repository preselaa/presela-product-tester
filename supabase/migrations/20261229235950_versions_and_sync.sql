-- rev goes up by one each time something that shows on the page changes. synced_rev is the rev that Shopify has confirmed.
alter table public.products add column rev int not null default 1, add column synced_rev int, add column synced_at timestamptz, add column synced_mark text;

create table public.product_versions (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products on delete cascade,
  rev int not null, made_at timestamptz not null default now(), made_by text not null check (made_by in ('you','claude')), changed text[] not null default '{}', data jsonb not null
);
create index product_versions_recent on public.product_versions (product_id, made_at desc);
alter table public.product_versions enable row level security;
revoke all on public.product_versions from anon, authenticated; grant select on public.product_versions to authenticated; grant all on public.product_versions to service_role;
create policy owner_read on public.product_versions for select to authenticated using ((select private.is_owner()));

-- Everything a shopper could see. Scores and notes are left out, so they never count as a change.
create function private.page_content(p public.products) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('page', p.page - array['score','checked_key','unsupported','accepted','plan','fixed'], 'page_options', p.page_options, 'template_base', p.template_base, 'for_gift', p.for_gift, 'free_gift', p.free_gift, 'sample_reviews', p.sample_reviews,
    'price_1', p.price_1, 'price_2', p.price_2, 'price_3', p.price_3, 'compare_1', p.compare_1, 'compare_2', p.compare_2, 'compare_3', p.compare_3, 'item_cost', p.item_cost, 'ship_cost', p.ship_cost, 'tax_cost', p.tax_cost, 'cost_2', p.cost_2, 'cost_3', p.cost_3)
$$;
create function private.what_changed(a jsonb, b jsonb) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(k order by k), '{}') from (
    select 'page.' || k as k from (select jsonb_object_keys(coalesce(nullif(a->'page','null'),'{}')) k union select jsonb_object_keys(coalesce(nullif(b->'page','null'),'{}'))) x where a->'page'->k is distinct from b->'page'->k
    union all select k from jsonb_object_keys(b) k where k <> 'page' and a->k is distinct from b->k) y
$$;
create function private.track_page() returns trigger language plpgsql security definer set search_path = '' as $$
declare a jsonb := private.page_content(old); b jsonb := private.page_content(new); bot boolean := coalesce(auth.role(), 'service_role') = 'service_role';
begin
  if a = b then return new; end if;
  new.rev := old.rev + 1;
  -- Claude's changes always leave a copy of what was there. Your typing leaves one at most every 2 minutes.
  if old.page is not null and (bot or not exists (select 1 from public.product_versions v where v.product_id = old.id and v.made_at > now() - interval '2 minutes')) then
    insert into public.product_versions (product_id, rev, made_by, changed, data) values (old.id, old.rev, case when bot then 'claude' else 'you' end, private.what_changed(a, b), a);
    delete from public.product_versions v where v.product_id = old.id and v.id not in (select id from public.product_versions where product_id = old.id order by made_at desc limit 60);
  end if;
  return new;
end $$;
create trigger z_track_page before update on public.products for each row execute function private.track_page();

-- Saves a copy of the page as it is right now. Used before a restore, so nothing is ever lost.
create function public.keep_version(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare p public.products; d jsonb;
begin
  if not (select private.is_owner()) then raise exception 'Not allowed'; end if;
  select * into p from public.products where id = p_id; if p.page is null then return; end if; d := private.page_content(p);
  if (select data from public.product_versions where product_id = p_id order by made_at desc limit 1) is distinct from d then insert into public.product_versions (product_id, rev, made_by, changed, data) values (p_id, p.rev, 'you', '{restore}', d); end if;
end $$;
revoke all on function public.keep_version(uuid) from public, anon; grant execute on function public.keep_version(uuid) to authenticated;

-- Photos, reviews and store settings are on the page too, so changing them also makes the Shopify copy old.
create function private.bump_from_asset() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.selected is distinct from old.selected or (new.selected and (new.sort is distinct from old.sort or new.alt is distinct from old.alt)) then update public.products set rev = rev + 1 where id = new.product_id and page is not null; end if; return null;
end $$;
create trigger bump_page after update of selected, sort, alt on public.assets for each row execute function private.bump_from_asset();
create function private.bump_from_review() returns trigger language plpgsql security definer set search_path = '' as $$
declare pid uuid := case when tg_op = 'DELETE' then old.product_id else new.product_id end;
begin update public.products set rev = rev + 1 where page is not null and (id = pid or pid is null); return null; end $$;
create trigger bump_page after insert or update or delete on public.reviews for each row execute function private.bump_from_review();
create function private.bump_from_settings() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.page_options, new.delivery_min, new.delivery_max, new.ship_hours, new.rules->'off') is distinct from (old.page_options, old.delivery_min, old.delivery_max, old.ship_hours, old.rules->'off') then update public.products set rev = rev + 1 where synced_rev is not null; end if; return null;
end $$;
create trigger bump_page after update on public.settings for each row execute function private.bump_from_settings();

-- Placeholder words for the review spots. They say what a real review there should cover, so they can never pass for one.
create or replace function private.fill_samples() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.page is null or new.sample_reviews = '[]' or jsonb_path_exists(coalesce(new.sample_reviews, '[]'), '$[*] ? (@.edited == true || @.guide == true)') then return new; end if;
  if new.sample_reviews is null or (old.page->>'title') is distinct from (new.page->>'title') then new.sample_reviews := public.make_samples(new.page->>'title'); end if;
  return new;
end $$;
create or replace function public.make_samples(title text) returns jsonb language plpgsql set search_path = '' as $$
declare
  main text := btrim(regexp_replace(lower(split_part(split_part(split_part(coalesce(title, ''), ',', 1), ' for ', 1), ' with ', 1)), '[^a-z0-9 -]', '', 'g')); w text[] := regexp_split_to_array(main, '\s+'); c int := coalesce(array_length(w, 1), 0);
  noun text := case when main = '' then 'product' when c = 1 then w[1] else w[c - 1] || ' ' || w[c] end; days int[]; names text[];
  bank text[] := array['Short spot. One line from a buyer on the best thing about the {n}.', 'Short spot. One line on the problem the {n} took away.', 'Short spot. One line on how easy the {n} was to start using.',
    'Long spot. A buyer tells what was going wrong before the {n}, what they had tried, what made them order, and what a normal day looks like now. This is the story other buyers will see themselves in.',
    'Medium spot. A buyer who was not sure at first says what almost stopped them from getting the {n}, and what changed their mind.', 'Medium spot. How the {n} holds up next to the cheap one they had before. The more exact, the better.', 'Smaller spot. Where they use the {n} at home.',
    'Long spot. A buyer who got the {n} for someone else, or got a second one, says who it was for, why they picked it, and what that person said. This one helps people who are thinking about buying more than one.'];
begin
  select array_agg(d) into days from (select d from generate_series(6, 44) d order by random() limit 8) x;
  select array_agg(x) into names from (select x from unnest(array['Marlene P.', 'Sharon K.', 'Tina M.', 'Paula D.', 'Beth A.', 'Donna W.', 'Rick T.', 'Joe B.', 'Walt H.', 'Greg S.', 'Hank C.', 'Dale M.']) x order by random() limit 8) y;
  return (select jsonb_agg(jsonb_build_object('sample', true, 'made', current_date, 'noun', noun, 'name', names[i], 'date', 'Ordered ' || to_char(current_date - days[i], 'FMMonth FMDD'), 'text', replace(bank[i], '{n}', noun)) order by i) from generate_series(1, 8) i);
end $$;
-- A price that never looked like a deal does not need a yes from you.
update public.products p set cost_is_regular_price = true where not coalesce(cost_is_regular_price, false) and exists (select 1 from public.sources s where s.product_id = p.id and s.kind = 'supplier' and s.status = 'done' and (s.found->>'price_is_deal') = 'false');
-- Old filler samples are swapped for the new placeholder words. Ones you edited stay.
update public.products p set sample_reviews = public.make_samples(p.page->>'title') where p.page is not null and jsonb_array_length(coalesce(p.sample_reviews, '[]')) = 8 and not jsonb_path_exists(p.sample_reviews, '$[*] ? (@.edited == true)');
