-- Security hardening after the audit of 2026-11-08.
-- activity_log accepts inserts from the signed-in user (the server actions write it with the
-- visitor's session). Called straight through the API, that insert could forge timestamps,
-- store large payloads or flood the table. This trigger closes those gaps.

create or replace function public.guard_activity_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  recent int;
begin
  -- The server decides who and when, whatever the client sent.
  new.user_id := auth.uid();
  new.created_at := now();

  if pg_column_size(new.details) > 1024 then
    raise exception 'activity details too large' using errcode = '22023';
  end if;
  if new.book_id is not null and char_length(new.book_id) > 200 then
    raise exception 'book id too long' using errcode = '22023';
  end if;

  select count(*) into recent
  from public.activity_log
  where user_id = new.user_id and created_at > now() - interval '1 minute';
  if recent >= 60 then
    raise exception 'too many activity entries' using errcode = '54000';
  end if;

  return new;
end;
$$;

create trigger activity_log_guard_insert
  before insert on public.activity_log
  for each row execute function public.guard_activity_insert();
