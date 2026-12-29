-- The criteria report, what competitor research found, and the ad ideas. Only the engine writes these.
alter table public.products add column research jsonb check (research is null or length(research::text) < 60000), add column ad_ideas jsonb check (ad_ideas is null or length(ad_ideas::text) < 60000);
alter table public.sources drop constraint sources_method_check, add constraint sources_method_check check (method in ('link','paste','helper','upload','found'));
