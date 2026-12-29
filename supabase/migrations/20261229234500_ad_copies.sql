-- How many copies of an ad are running, and its own words, so the same ad can be matched across stores.
alter table public.ads add column copies int check (copies between 1 and 100000), add column words text check (length(words) <= 700);
