-- What you changed on the Rules page: rules that are off, and rules with new words. Also lets the Shop channel be turned on.
alter table public.settings add column rules jsonb not null default '{}' check (jsonb_typeof(rules) = 'object' and length(rules::text) < 40000);
alter table public.settings drop constraint settings_channels_check, add constraint settings_channels_check check (channels <@ array['Online Store','Facebook & Instagram','TikTok','Shop'] and 'Online Store' = any(channels));
