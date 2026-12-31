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
