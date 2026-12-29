-- Sample reviews that name the product on the page. For the private draft preview only.
-- They never say how well the product works. Only a real buyer can say that.
create or replace function public.make_samples(title text) returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  main text := btrim(regexp_replace(lower(split_part(split_part(split_part(coalesce(title, ''), ',', 1), ' for ', 1), ' with ', 1)), '[^a-z0-9 -]', '', 'g'));
  w text[] := regexp_split_to_array(main, '\s+'); c int := coalesce(array_length(w, 1), 0);
  noun text := case when main = '' then 'order' when c = 1 then w[1] else w[c - 1] || ' ' || w[c] end;
  many boolean := noun ~ '[^s]s$'; out jsonb := '[]'; names text[] := '{}'; days int[]; r record; who text;
begin
  select array_agg(d) into days from (select d from generate_series(6, 44) d order by random() limit 8) x;
  for r in
    with bank(size, g, t) as (values
      ('top', 'f', 'My husband saw the {n} on the counter and thought I got {them} for him lol'),
      ('top', 'm', 'My wife saw the {n} on the counter and thought I got {them} for her lol'),
      ('top', 'a', 'Got the {n} for my sister and she already asked where I found {them}.'),
      ('top', 'a', 'saw the {n} on my phone one night and just ordered {them} right then'),
      ('top', 'a', 'The {n} came on a Tuesday. Had the box open before I got back inside.'),
      ('top', 'a', 'Neighbor saw the {n} when she came over. Now she wants the link.'),
      ('s', 'a', 'Ordered the {n} late at night, forgot all about it, then the box showed up.'),
      ('s', 'a', 'the {n} {was} sitting on the porch when i got home from work. opened {them} after dinner'),
      ('s', 'm', 'Bought the {n} because my wife told me to. She was happy, so I am happy.'),
      ('m', 'f', 'I had the {n} open on my phone for about a week before I ordered. My friend Carol finally said just get {them} already, so I did. She likes to remind me.'),
      ('m', 'f', 'My daughter helped me order the {n} because I am not great with computers. She was over the day the box came, so we opened it together.'),
      ('m', 'm', 'Showed the {n} to my brother when he stopped by. He picked {them} up, turned {them} over twice, and asked me what I paid. That is a lot of interest coming from him.'),
      ('m', 'a', 'I sent my mom a picture of the {n} the day {they} got here. She called me ten minutes later and asked me to order some for her house too.'),
      ('l', 'f', 'The {n} had been on my list since summer. I keep it on a pad by the phone and my husband likes to tease me about how long it gets. So when the box came I made a big show of crossing it off in front of him. Then he sat down and started looking the {n} over himself, and now he has a list too.'),
      ('l', 'm', 'I do not write reviews much, but my kids told me I should. I ordered the {n} after seeing an ad one morning with my coffee. My wife asked what was in the box and I told her to guess. She did not even get close. We put the {n} out on the kitchen table and talked about it all through lunch.'),
      ('l', 'a', 'So my neighbor and I both ordered the {n} on the same day without telling each other. Hers came in the morning and mine came after lunch. She walked over to show me the {n} and I was standing there holding the same box. We laughed about it for a good while. Now we joke that we have to check with each other before we buy anything.'),
      ('l', 'a', 'Bought the {n} as a gift, then opened the box to take a look and ended up keeping {them}. I had to go back and order again for my friend. She got hers the next week and I told her the whole story. She said she would have done the same thing.')
    ), mixed as (select *, row_number() over (partition by size order by random()) k from bank)
    , picked as (select *, case when size = 'top' then k when size = 'l' then case k when 1 then 4 else 7 end when size = 's' then 5 when k = 1 then 6 else 8 end spot from mixed where (size = 'top' and k <= 3) or (size in ('l', 'm') and k <= 2) or (size = 's' and k = 1))
    select *, row_number() over (order by spot) i from picked order by spot
  loop
    select x into who from unnest(case r.g when 'f' then array['Marlene P.', 'Sharon K.', 'Tina M.', 'Paula D.', 'Beth A.', 'Donna W.', 'Linda G.', 'Carla H.'] when 'm' then array['Rick T.', 'Joe B.', 'Walt H.', 'Greg S.', 'Hank C.', 'Dale M.', 'Ron F.', 'Steve L.'] else array['Marlene P.', 'Sharon K.', 'Tina M.', 'Paula D.', 'Donna W.', 'Rick T.', 'Joe B.', 'Greg S.', 'Dale M.', 'Ron F.'] end) x where x <> all(names) order by random() limit 1;
    names := names || who;
    out := out || jsonb_build_object('sample', true, 'made', current_date, 'noun', noun, 'name', who, 'date', 'Ordered ' || to_char(current_date - days[r.i], 'FMMonth FMDD'),
      'text', replace(replace(replace(replace(r.t, '{n}', noun), '{them}', case when many then 'them' else 'it' end), '{they}', case when many then 'they' else 'it' end), '{was}', case when many then 'were' else 'was' end));
  end loop;
  return out;
end $$;
revoke all on function public.make_samples(text) from public, anon; grant execute on function public.make_samples(text) to authenticated, service_role;

-- Fills them in when a page is written, and again if the product name on the page changes. Samples you edited or removed are left alone.
create or replace function private.fill_samples() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.page is null or new.sample_reviews = '[]' or jsonb_path_exists(coalesce(new.sample_reviews, '[]'), '$[*] ? (@.edited == true)') then return new; end if;
  if new.sample_reviews is null or (old.page->>'title') is distinct from (new.page->>'title') then new.sample_reviews := public.make_samples(new.page->>'title'); end if;
  return new;
end $$;
create trigger fill_samples before update of page on public.products for each row execute function private.fill_samples();
