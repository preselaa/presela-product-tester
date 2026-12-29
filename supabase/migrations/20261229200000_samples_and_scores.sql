-- Samples for the private preview (never real, never sent to Shopify), and the new scoring step.
alter table public.products add column sample_reviews jsonb check (sample_reviews is null or (jsonb_typeof(sample_reviews) = 'array' and length(sample_reviews::text) < 20000));
grant update (sample_reviews) on public.products to authenticated;
