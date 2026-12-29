-- The buyer study behind each review spot, and extra page styles picked from your theme.
alter table public.products add column review_guide jsonb check (review_guide is null or length(review_guide::text) < 30000);
alter table public.settings add column extra_looks jsonb not null default '[]' check (jsonb_typeof(extra_looks) = 'array' and length(extra_looks::text) < 20000);
grant update (extra_looks) on public.settings to authenticated;
alter table public.products drop constraint products_template_base_check, add constraint products_template_base_check check (template_base ~ '^[a-z0-9][a-z0-9_-]{0,59}$' and template_base !~ '-pt-');
alter table public.settings drop constraint default_look_ok, add constraint default_look_ok check (default_look ~ '^[a-z0-9][a-z0-9_-]{0,59}$' and default_look !~ '-pt-');
