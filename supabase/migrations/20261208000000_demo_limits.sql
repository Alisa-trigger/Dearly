-- PROPOSED, forward-only. Usage limits for "Try Dearly AI", the fictional demonstration.
-- Stores only who asked and when: no question, answer or diary text. Deletes no user data.
begin;

create table public.demo_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  asked_at timestamptz not null default now()
);
create index demo_usage_asked_at on public.demo_usage (asked_at);
create index demo_usage_user on public.demo_usage (user_id, asked_at);
-- No policies and no grants: only the function below reads or writes it.
alter table public.demo_usage enable row level security;
revoke all on public.demo_usage from anon, authenticated;
grant all on public.demo_usage to service_role;

-- Records one demo question for the caller if every limit allows it.
-- The limits are here, not in arguments, so a caller cannot choose them.
create function public.claim_demo_question()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  stamp timestamptz;
begin
  if me is null then return 'not_allowed'; end if;
  -- One claim at a time, so two requests cannot both take the last place.
  perform pg_advisory_xact_lock(hashtext('dearly.demo_usage'));
  stamp := clock_timestamp();
  delete from public.demo_usage u where u.asked_at < stamp - interval '1 day';
  if (select count(*) from public.demo_usage u where u.user_id = me and u.asked_at > stamp - interval '1 minute') >= 6 then
    return 'user_minute';
  end if;
  if (select count(*) from public.demo_usage u where u.user_id = me) >= 30 then return 'user_day'; end if;
  if (select count(*) from public.demo_usage u where u.asked_at > stamp - interval '1 minute') >= 10 then
    return 'busy';
  end if;
  if (select count(*) from public.demo_usage) >= 400 then return 'day_full'; end if;
  insert into public.demo_usage (user_id, asked_at) values (me, stamp);
  return 'ok';
end;
$$;

revoke execute on function public.claim_demo_question() from public, anon;
grant execute on function public.claim_demo_question() to authenticated;

commit;
