-- Run once in the Supabase SQL Editor. No Project 4 tables are changed.
begin;

-- Covers can be read immediately. The text has a separate, time-based policy.
create table public.letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  paper text not null check (paper in ('lilac','peach','mint','pink','sky','butter')),
  created_at timestamptz not null default now(),
  unlock_at timestamptz not null check (unlock_at > created_at and isfinite(unlock_at)),
  opened boolean not null default false,
  unique (id, user_id)
);

create table public.letter_texts (
  letter_id uuid primary key,
  user_id uuid not null default auth.uid(),
  message text not null check (char_length(btrim(message)) between 1 and 4000),
  foreign key (letter_id, user_id) references public.letters(id, user_id) on delete cascade
);
create index letters_by_owner on public.letters(user_id, created_at desc);
create index texts_by_owner on public.letter_texts(user_id);

alter table public.letters enable row level security;
alter table public.letter_texts enable row level security;

-- Remove broad defaults. In particular, clients cannot change user_id or unlock_at.
revoke all on public.letters, public.letter_texts from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select, delete on public.letters to authenticated;
grant insert (title, paper, unlock_at), update (title, paper, opened)
  on public.letters to authenticated;
grant select, insert (letter_id, message) on public.letter_texts to authenticated;

create policy "list my covers" on public.letters for select to authenticated
  using (user_id = (select auth.uid()));
create policy "seal my letter" on public.letters for insert to authenticated
  with check (user_id = (select auth.uid()) and unlock_at > now() and not opened);
create policy "edit my cover" on public.letters for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (not opened or unlock_at <= now()));
create policy "delete my letter" on public.letters for delete to authenticated
  using (user_id = (select auth.uid()));

-- Even the author can only read the words when the database clock reaches the date.
create policy "read my unlocked text" on public.letter_texts for select to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.letters l
    where l.id = letter_texts.letter_id and l.user_id = (select auth.uid())
      and l.unlock_at <= now()
  ));
create policy "write my text once" on public.letter_texts for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.letters l
    where l.id = letter_texts.letter_id and l.user_id = (select auth.uid())
      and l.unlock_at > now()
  ));
create policy "sealed words never change" on public.letter_texts for update to authenticated
  using (false) with check (false);
create policy "remove only through the cover" on public.letter_texts for delete to authenticated
  using (false);

-- A single transaction saves both rows. The caller's JWT supplies both owner IDs.
-- SECURITY INVOKER keeps all grants and row policies in effect.
create function public.seal_letter(p_title text, p_paper text, p_unlock_at timestamptz, p_message text)
returns setof public.letters
language plpgsql security invoker set search_path = ''
as $$
declare
  cover public.letters%rowtype;
begin
  insert into public.letters (title, paper, unlock_at)
    values (p_title, p_paper, p_unlock_at) returning * into cover;
  insert into public.letter_texts (letter_id, message)
    values (cover.id, p_message);
  return next cover;
end;
$$;
revoke all on function public.seal_letter(text,text,timestamptz,text) from public, anon;
grant execute on function public.seal_letter(text,text,timestamptz,text) to authenticated;

commit;
