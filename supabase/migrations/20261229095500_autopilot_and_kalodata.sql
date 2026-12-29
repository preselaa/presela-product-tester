alter table public.sources drop constraint sources_kind_check, drop constraint sources_status_check;
alter table public.sources add constraint sources_kind_check check (kind in ('supplier','competitor','kalodata')), add constraint sources_status_check check (status in ('waiting','queued','reading','done','blocked','error'));
alter table public.products add column auto boolean not null default false, add column auto_steps int not null default 0, add column auto_note text, add column name_auto boolean not null default false, add column tiktok jsonb, add column upsells jsonb;
