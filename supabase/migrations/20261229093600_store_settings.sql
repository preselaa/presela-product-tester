alter table public.settings
  add column store_domain text check (store_domain ~ '^[a-z0-9][a-z0-9-]*\.myshopify\.com$'),
  add column store_name text not null default 'My store' check (length(store_name) between 1 and 60),
  add column theme_repo text check (theme_repo ~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'),
  add column theme_branch text not null default 'main' check (theme_branch ~ '^[A-Za-z0-9_./-]{1,80}$' and theme_branch !~ '\.\.'),
  add column default_look text not null default 'store',
  add column product_tags text[] not null default '{}',
  add column channels text[] not null default array['Online Store','Facebook & Instagram','TikTok']
    check (channels <@ array['Online Store','Facebook & Instagram','TikTok'] and 'Online Store' = any(channels));
alter table public.products drop constraint products_template_base_check;
alter table public.products add constraint products_template_base_check check (template_base ~ '^(universal-[a-z0-9-]+|valentine|store)$');
alter table public.products alter column template_base set default 'store';
alter table public.settings add constraint default_look_ok check (default_look ~ '^(universal-[a-z0-9-]+|valentine|store)$');
