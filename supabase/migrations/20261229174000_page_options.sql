-- Your page rules, and what is different on one page: color, parts that are off, and notes.
alter table public.settings add column page_rules text not null default '' check (length(page_rules) <= 4000), add column page_options jsonb not null default '{}' check (jsonb_typeof(page_options) = 'object' and length(page_options::text) < 2000);
alter table public.products add column page_notes text not null default '' check (length(page_notes) <= 3000), add column page_options jsonb not null default '{}' check (jsonb_typeof(page_options) = 'object' and length(page_options::text) < 2000), add column auto_draft boolean not null default false;
grant insert (page_notes,page_options,auto_draft), update (page_notes,page_options,auto_draft) on public.products to authenticated;
