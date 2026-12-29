alter table public.products add column template_base text not null default 'universal-pro' check (template_base ~ '^(universal-[a-z0-9-]+|valentine)$');
grant insert (template_base), update (template_base) on public.products to authenticated;
create function private.lock_style() returns trigger language plpgsql set search_path = '' as $$
begin if old.template_suffix is not null and new.template_base <> old.template_base then raise exception 'The style is set once the draft is made'; end if; return new; end $$;
revoke all on function private.lock_style() from public, anon, authenticated;
create trigger lock_style before update on public.products for each row execute function private.lock_style();
