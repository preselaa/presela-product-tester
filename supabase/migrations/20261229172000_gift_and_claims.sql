-- Who the page talks to, whether it gets the free gift tag, and claims the owner says are true.
alter table public.products add column for_gift boolean not null default false, add column free_gift boolean not null default true,
  add column my_claims text not null default '' check (length(my_claims) <= 3000);
grant insert (for_gift,free_gift,my_claims), update (for_gift,free_gift,my_claims) on public.products to authenticated;
