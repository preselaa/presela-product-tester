-- Where a review goes (null = the tool decides by length) and whether that person really ordered.
alter table public.reviews add column place text check (place in ('top','bottom')), add column verified boolean not null default false;
