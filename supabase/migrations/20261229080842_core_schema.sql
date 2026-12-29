
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create table private.app_owner (email text primary key check (email = lower(email)));
insert into private.app_owner(email) values ('OWNER_EMAIL_HERE');

create function private.is_owner() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join private.app_owner o on o.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  );
$$;
revoke all on function private.is_owner() from public, anon;
grant execute on function private.is_owner() to authenticated, service_role;

-- Signups off: no account can exist unless its email is the owner's.
create function private.block_other_signups() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email is null or not exists (select 1 from private.app_owner where email = lower(new.email)) then
    raise exception 'Signups are off for this app';
  end if;
  return new;
end $$;
revoke all on function private.block_other_signups() from public, anon, authenticated;
grant usage on schema private to supabase_auth_admin;
create trigger block_other_signups before insert or update of email on auth.users
  for each row execute function private.block_other_signups();

create table public.settings (
  id int primary key default 1 check (id = 1),
  daily_cap_usd numeric not null default 3 check (daily_cap_usd >= 0 and daily_cap_usd <= 100),
  monthly_cap_usd numeric not null default 100 check (monthly_cap_usd >= 0 and monthly_cap_usd <= 1000),
  delivery_min int not null default 5 check (delivery_min between 1 and 60),
  delivery_max int not null default 8 check (delivery_max between 1 and 30),
  ship_hours int not null default 24 check (ship_hours between 1 and 240),
  card_fee_pct numeric not null default 5.5,
  card_fee_fixed numeric not null default 0.20,
  shipping_income numeric not null default 4.95,
  protection_price numeric not null default 2.95,
  protection_rate numeric not null default 0.667 check (protection_rate between 0 and 1),
  updated_at timestamptz not null default now(),
  check (delivery_max >= delivery_min)
);
insert into public.settings(id) values (1);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 200),
  status text not null default 'new' check (status in ('new','researching','building','ready','draft','live','killed')),
  photo_url text,
  item_cost numeric check (item_cost >= 0), ship_cost numeric check (ship_cost >= 0), tax_cost numeric check (tax_cost >= 0),
  cost_2 numeric check (cost_2 >= 0), cost_3 numeric check (cost_3 >= 0),
  cost_is_regular_price boolean not null default false,
  price_1 numeric, price_2 numeric, price_3 numeric,
  compare_1 numeric, compare_2 numeric, compare_3 numeric,
  active_ads int check (active_ads >= 0), longest_ad_days int check (longest_ad_days >= 0),
  fits_35 boolean, can_undercut boolean, no_sizes boolean, easy_upsell boolean, all_year boolean,
  facts jsonb not null default '[]'::jsonb,
  page jsonb,
  page_checks jsonb not null default '[]'::jsonb,
  checklist jsonb not null default '{}'::jsonb,
  shopify_product_id text, shopify_handle text, template_suffix text unique, theme_commit text,
  approved_at timestamptz, published_at timestamptz,
  notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  domain text not null unique check (domain = lower(domain) and length(domain) > 3),
  said_yes boolean not null default false,
  who text, granted_on date, note text, proof_path text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (not said_yes or (length(trim(coalesce(who,''))) > 1 and granted_on is not null))
);

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products on delete cascade,
  kind text not null check (kind in ('supplier','competitor')),
  url text, domain text,
  method text not null default 'link' check (method in ('link','paste','helper','upload')),
  status text not null default 'waiting' check (status in ('waiting','reading','done','blocked','error')),
  message text, title text, raw_text text, found jsonb,
  created_at timestamptz not null default now()
);
create index on public.sources(product_id);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products on delete cascade,
  source_id uuid references public.sources on delete set null,
  origin text not null check (origin in ('supplier','competitor','upload')),
  domain text,
  kind text not null default 'image' check (kind in ('image','video')),
  url text, storage_path text,
  selected boolean not null default false,
  sort int not null default 0,
  flagged boolean not null default false, flag_reason text, checked boolean not null default false,
  flag_ok boolean not null default false,
  alt text, shows text,
  shopify_file_id text, shopify_url text, shopify_name text,
  created_at timestamptz not null default now(),
  check (url is not null or storage_path is not null),
  check (origin <> 'competitor' or domain is not null)
);
create index on public.assets(product_id);
create index on public.assets(source_id);
create unique index on public.assets(product_id, url);

-- The permission rule lives in the database, so no screen or function can skip it.
create function private.check_asset_permission() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and (new.origin <> old.origin or new.domain is distinct from old.domain
      or new.url is distinct from old.url) then
    raise exception 'Where an image came from cannot be changed';
  end if;
  if new.selected and new.origin = 'competitor' and not exists
     (select 1 from public.permissions p where p.domain = new.domain and p.said_yes) then
    raise exception 'No permission saved for %. Ask the owner first.', new.domain;
  end if;
  return new;
end $$;
revoke all on function private.check_asset_permission() from public, anon, authenticated;
create trigger check_asset_permission before insert or update on public.assets
  for each row execute function private.check_asset_permission();

create function private.permission_removed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' or not new.said_yes then
    update public.assets set selected = false where domain = old.domain and origin = 'competitor' and selected;
  end if;
  return coalesce(new, old);
end $$;
revoke all on function private.permission_removed() from public, anon, authenticated;
create trigger permission_removed after update or delete on public.permissions
  for each row execute function private.permission_removed();

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products on delete cascade, -- null = store review for every page
  name text not null check (length(name) between 1 and 60),
  body text not null check (length(body) between 3 and 1200),
  rating int not null default 5 check (rating between 1 and 5),
  review_date text, came_from text not null check (length(trim(came_from)) > 1),
  is_real boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.reviews(product_id);

create table public.ads (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products on delete cascade,
  advertiser text not null, started_on date, days_running int, hook text, offer text, price text, ad_url text,
  library_id text, how text not null default 'paste' check (how in ('paste','helper','typed')),
  created_at timestamptz not null default now()
);
create index on public.ads(product_id);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products on delete cascade,
  kind text not null, status text not null default 'running' check (status in ('running','done','error')),
  step text, progress int not null default 0 check (progress between 0 and 100), error text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.jobs(product_id, created_at desc);
-- One job at a time per product stops double clicks from building twice.
create unique index one_running_job on public.jobs(product_id) where status = 'running';

create table public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products on delete set null,
  purpose text not null, model text not null,
  input_tokens int not null default 0, output_tokens int not null default 0,
  cost_usd numeric not null, settled boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.ai_usage(created_at);
create index on public.ai_usage(product_id);

create function private.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger touch before update on public.settings for each row execute function private.touch();
create trigger touch before update on public.products for each row execute function private.touch();
create trigger touch before update on public.permissions for each row execute function private.touch();
create trigger touch before update on public.jobs for each row execute function private.touch();

-- Spending cap: holds the worst-case cost BEFORE a Claude call. The lock stops two calls slipping past together.
create function public.reserve_ai(p_product uuid, p_purpose text, p_model text, p_max numeric)
returns uuid language plpgsql security definer set search_path = '' as $$
declare s public.settings; d numeric; m numeric; r uuid; day0 timestamptz; mon0 timestamptz;
begin
  perform pg_advisory_xact_lock(724001);
  select * into s from public.settings where id = 1;
  day0 := date_trunc('day', now() at time zone 'America/Los_Angeles') at time zone 'America/Los_Angeles';
  mon0 := date_trunc('month', now() at time zone 'America/Los_Angeles') at time zone 'America/Los_Angeles';
  select coalesce(sum(cost_usd),0) into d from public.ai_usage where created_at >= day0;
  select coalesce(sum(cost_usd),0) into m from public.ai_usage where created_at >= mon0;
  if d + p_max > s.daily_cap_usd then raise exception 'CAP: Daily limit reached ($% of $% used today).', round(d,2), s.daily_cap_usd; end if;
  if m + p_max > s.monthly_cap_usd then raise exception 'CAP: Monthly limit reached ($% of $%).', round(m,2), s.monthly_cap_usd; end if;
  insert into public.ai_usage(product_id,purpose,model,cost_usd) values (p_product,p_purpose,p_model,p_max) returning id into r;
  return r;
end $$;
revoke all on function public.reserve_ai(uuid,text,text,numeric) from public, anon, authenticated;
grant execute on function public.reserve_ai(uuid,text,text,numeric) to service_role;

-- Row level security: owner only, on every table.
do $$ declare t text; begin
  foreach t in array array['settings','products','permissions','sources','assets','reviews','ads','jobs','ai_usage'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke all on public.%I from authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  foreach t in array array['products','permissions','sources','assets','reviews','ads'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy owner_only on public.%I for all to authenticated using ((select private.is_owner())) with check ((select private.is_owner()))', t);
  end loop;
end $$;
grant select, update on public.settings to authenticated;
create policy owner_read on public.settings for select to authenticated using ((select private.is_owner()));
create policy owner_change on public.settings for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
grant select on public.jobs, public.ai_usage to authenticated;
create policy owner_read on public.jobs for select to authenticated using ((select private.is_owner()));
create policy owner_read on public.ai_usage for select to authenticated using ((select private.is_owner()));
alter table private.app_owner enable row level security;

-- Columns only the engine may write (so the screen cannot fake an approval or point at another product).
revoke insert, update on public.products from authenticated;
grant insert (name,notes,photo_url,item_cost,ship_cost,tax_cost,cost_2,cost_3,cost_is_regular_price,price_1,price_2,price_3,compare_1,compare_2,compare_3,active_ads,longest_ad_days,fits_35,can_undercut,no_sizes,easy_upsell,all_year,checklist) on public.products to authenticated;
grant update (name,notes,photo_url,item_cost,ship_cost,tax_cost,cost_2,cost_3,cost_is_regular_price,price_1,price_2,price_3,compare_1,compare_2,compare_3,active_ads,longest_ad_days,fits_35,can_undercut,no_sizes,easy_upsell,all_year,checklist,page) on public.products to authenticated;
revoke insert, update on public.assets from authenticated;
grant insert (product_id,source_id,origin,domain,kind,url,storage_path,selected,sort,alt) on public.assets to authenticated;
grant update (selected,sort,alt,flag_ok) on public.assets to authenticated;

-- Private file storage.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('files','files',false,52428800,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/quicktime']);
create policy files_read on storage.objects for select to authenticated using (bucket_id='files' and (select private.is_owner()));
create policy files_add on storage.objects for insert to authenticated with check (bucket_id='files' and (select private.is_owner()));
create policy files_delete on storage.objects for delete to authenticated using (bucket_id='files' and (select private.is_owner()));

