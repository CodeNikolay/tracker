-- Database of the tracker. Run it once in the SQL editor of Supabase; running it again does no harm.
--
-- Every account has its own documents, the same ones that the app keeps in the browser (see
-- js/store.js): "cfg" with the settings, "d-2026-05-31" with one day, "timer" with the session.

create table if not exists public.documents (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (id ~ '^(cfg|timer|d-\d{4}-\d{2}-\d{2})$'),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  version integer not null default 1, -- goes up with every change
  updated_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create index if not exists documents_by_change on public.documents (user_id, updated_at, id);

-- Everybody only sees their own documents. Without this rule nobody would see anything.
alter table public.documents enable row level security;

drop policy if exists "Own documents" on public.documents;
create policy "Own documents" on public.documents
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- Reading is allowed directly, writing only with the function below. Visitors without an account
-- may do neither.
revoke all on public.documents from anon, authenticated;
grant select on public.documents to authenticated;

-- Saves a document if it is still the version that the device knows (0 for a new one). Otherwise
-- another device was faster: nothing is changed and the app gets that version to combine both.
create or replace function public.save_document(p_id text, p_content jsonb, p_version integer)
returns table (saved boolean, content jsonb, version integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_version integer;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if octet_length(p_content::text) > 200000 then
    raise exception 'The document is too large' using errcode = '22001';
  end if;

  update public.documents d
    set content = p_content, version = d.version + 1, updated_at = clock_timestamp()
    where d.user_id = v_user and d.id = p_id and d.version = p_version
    returning d.version into v_version;

  if v_version is null and p_version = 0 then
    if (select count(*) from public.documents d where d.user_id = v_user) >= 20000 then
      raise exception 'Too many documents' using errcode = '54000';
    end if;
    insert into public.documents as d (user_id, id, content)
      values (v_user, p_id, p_content)
      on conflict do nothing
      returning d.version into v_version;
  end if;

  if v_version is not null then
    return query select true, p_content, v_version;
  else
    return query
      select false, d.content, d.version from public.documents d
      where d.user_id = v_user and d.id = p_id;
  end if;
end;
$$;

-- Deletes the own account. The documents go with it.
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.save_document(text, jsonb, integer) from public, anon;
revoke execute on function public.delete_account() from public, anon;
grant execute on function public.save_document(text, jsonb, integer) to authenticated;
grant execute on function public.delete_account() to authenticated;

-- ---------- Shared foods ----------
--
-- Foods that users have created. A new one waits until an admin has approved it, only then
-- everybody sees it. Make an account an admin once in the SQL editor:
--
--   insert into public.admins select id from auth.users where email = 'name@example.com';

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  serving numeric not null check (serving > 0 and serving <= 5000), -- grams
  nutrients jsonb not null, -- per 100 g, in the order of NUTRIENTS in js/data/foods.js
  barcode text check (barcode ~ '^\d{8,14}$'),
  status text not null default 'pending' check (status in ('pending', 'approved')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default clock_timestamp()
);

create unique index if not exists foods_once_per_user on public.foods (created_by, lower(name));
create index if not exists foods_by_status on public.foods (status, name);

alter table public.foods enable row level security;

drop policy if exists "Approved foods, all for admins" on public.foods;
create policy "Approved foods, all for admins" on public.foods
  for select to anon, authenticated
  using (status = 'approved' or (select public.is_admin()));

-- Who has created a food is not shown to anybody.
revoke all on public.foods from anon, authenticated;
grant select (id, name, serving, nutrients, barcode, status, created_at)
  on public.foods to anon, authenticated;

-- 20 numbers from 0 to 100000
create or replace function public.are_nutrients(p_values jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(p_values) <> 'array' or jsonb_array_length(p_values) <> 20 then false
    else not exists (
      select 1 from jsonb_array_elements(p_values) v
      where case when jsonb_typeof(v) = 'number' then (v #>> '{}')::numeric not between 0 and 100000
        else true end
    )
  end;
$$;

-- Hands in a food. Handing it in again changes it as long as it is waiting.
create or replace function public.submit_food(
  p_name text, p_serving numeric, p_nutrients jsonb, p_barcode text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if public.are_nutrients(p_nutrients) is not true then
    raise exception 'The nutrition values are not valid' using errcode = '22023';
  end if;
  if (select count(*) from public.foods f
      where f.created_by = auth.uid() and f.status = 'pending') >= 100 then
    raise exception 'Too many foods are waiting' using errcode = '54000';
  end if;
  insert into public.foods as f (name, serving, nutrients, barcode, created_by)
    values (btrim(p_name), p_serving, p_nutrients, p_barcode, auth.uid())
    on conflict (created_by, lower(name)) do update
      set serving = excluded.serving, nutrients = excluded.nutrients, barcode = excluded.barcode
      where f.status = 'pending';
end;
$$;

-- An admin approves a food or removes it, also one that was approved before.
create or replace function public.review_food(p_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only for admins' using errcode = '42501';
  end if;
  if p_approve then
    update public.foods f set status = 'approved' where f.id = p_id;
  else
    delete from public.foods f where f.id = p_id;
  end if;
end;
$$;

-- ---------- Estimates by AI ----------
--
-- Counts the estimates of a day, because each one costs money. The function in
-- supabase/functions/estimate-meal/ asks before every estimate.

create table if not exists public.estimates (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  count integer not null,
  primary key (user_id, day)
);
create index if not exists estimates_by_day on public.estimates (day);
alter table public.estimates enable row level security;
revoke all on public.estimates from anon, authenticated;

-- Returns ok, own_limit or shared_limit.
create or replace function public.count_estimate()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_own_limit constant integer := 15;
  c_shared_limit constant integer := 60;
  v_today date := (now() at time zone 'utc')::date;
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  -- One at a time, so that nobody gets past the limit with many requests at once
  perform pg_advisory_xact_lock(7041);
  if (select coalesce(sum(e.count), 0) from public.estimates e where e.day = v_today)
      >= c_shared_limit then
    return 'shared_limit';
  end if;
  if (select e.count from public.estimates e where e.day = v_today and e.user_id = auth.uid())
      >= c_own_limit then
    return 'own_limit';
  end if;
  insert into public.estimates as e (user_id, day, count) values (auth.uid(), v_today, 1)
    on conflict (user_id, day) do update set count = e.count + 1;
  return 'ok';
end;
$$;

revoke execute on function public.is_admin() from public;
revoke execute on function public.are_nutrients(jsonb) from public, anon, authenticated;
revoke execute on function public.submit_food(text, numeric, jsonb, text) from public, anon;
revoke execute on function public.review_food(uuid, boolean) from public, anon;
revoke execute on function public.count_estimate() from public, anon;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.submit_food(text, numeric, jsonb, text) to authenticated;
grant execute on function public.review_food(uuid, boolean) to authenticated;
grant execute on function public.count_estimate() to authenticated;
