-- ==========================================================================
-- Poprawki po audycie bezpieczeństwa z 1.12.2026 (commit 1c5ab54).
-- Numery w komentarzach (A4, A5, A6, A15) to numery znalezisk ze sprawozdania.
-- Lokalnie:   npx supabase migration up      (albo: npx supabase db reset)
-- W chmurze:  Supabase -> SQL Editor -> wklej cały plik -> Run
--             (albo: npx supabase db push)
-- ==========================================================================


-- --------------------------------------------------------------------------
-- A4. Nieużywane tabele i kubełek avatars – usuwamy powierzchnię ataku.
-- Strona nigdy nie korzystała z ratings, reading_goals, activity_log ani
-- z plików w avatars (zostały po wersji Next.js), a każdy zalogowany mógł
-- do nich pisać przez REST API.
-- --------------------------------------------------------------------------

drop view if exists public.book_rating_stats;
drop table if exists public.ratings;
drop table if exists public.reading_goals;
drop table if exists public.activity_log;            -- usuwa też trigger activity_log_guard_insert
drop function if exists public.guard_activity_insert();

-- Polityki dostępu do plików w kubełku avatars
drop policy if exists "Avatars are public" on storage.objects;
drop policy if exists "Users add their own avatar" on storage.objects;
drop policy if exists "Users change their own avatar" on storage.objects;
drop policy if exists "Users remove their own avatar" on storage.objects;

-- Sam kubełek: usuwamy go, a jeśli Storage na to nie pozwala (nowsze wersje
-- blokują bezpośrednie DELETE na tabelach storage albo w kubełku są pliki),
-- robimy go prywatnym. Bez polityk i tak nikt nie ma do niego dostępu.
do $$
begin
  delete from storage.buckets where id = 'avatars';
exception when others then
  update storage.buckets set public = false where id = 'avatars';
end;
$$;

-- Kolumna avatar_path w profiles nie ma już sensu – nikt nie może jej zmieniać.
-- REVOKE na całej tabeli odbiera też prawa do kolumn, potem oddajemy tylko display_name.
revoke update on public.profiles from public, anon, authenticated;
grant update (display_name) on public.profiles to authenticated;


-- --------------------------------------------------------------------------
-- A5. book_id musi wskazywać istniejącą książkę (klucz obcy do books.slug).
-- Najpierw usuwamy wiersze z książkami spoza katalogu (np. testowy
-- 'nie-ma-takiej-ksiazki'), inaczej klucza obcego nie da się dodać.
-- --------------------------------------------------------------------------

delete from public.user_books where book_id not in (select slug from public.books);
delete from public.reviews    where book_id not in (select slug from public.books);

alter table public.user_books
  add constraint user_books_book_id_fkey foreign key (book_id)
  references public.books (slug) on update cascade on delete cascade;

alter table public.reviews
  add constraint reviews_book_id_fkey foreign key (book_id)
  references public.books (slug) on update cascade on delete cascade;


-- --------------------------------------------------------------------------
-- A6. Recenzje: uprawnienia tylko do potrzebnych kolumn, warunek półki
-- także przy edycji, limit długości taki sam jak w formularzu.
-- --------------------------------------------------------------------------

-- (1) Zamiast GRANT na całą tabelę – GRANT na wybrane kolumny.
-- created_at, updated_at, id, author_name i title ustawia wyłącznie baza
-- (wartości domyślne i triggery). Próba wysłania np. created_at kończy się
-- błędem 42501 „permission denied”.
-- user_id i book_id są potrzebne przy upsert (INSERT … ON CONFLICT DO UPDATE);
-- ich nadużycie blokują polityki RLS poniżej.
revoke insert, update on public.reviews from public, anon, authenticated;
grant insert (user_id, book_id, stars, body) on public.reviews to authenticated;
grant update (user_id, book_id, stars, body) on public.reviews to authenticated;

-- To samo dla półek: created_at, updated_at i read_at ustawia baza.
revoke insert, update on public.user_books from public, anon, authenticated;
grant insert (user_id, book_id, status, is_favorite) on public.user_books to authenticated;
grant update (user_id, book_id, status, is_favorite) on public.user_books to authenticated;

-- (2) Edytować można tylko recenzję książki, która nadal jest na półce
-- „Przeczytane” – ten sam warunek co przy dodawaniu (polityka INSERT
-- „Users review books they have read” z migracji 20261130150000).
drop policy if exists "Users change their own reviews" on public.reviews;
create policy "Users change reviews of books they have read" on public.reviews
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.user_books
      where user_books.user_id = auth.uid()
        and user_books.book_id = reviews.book_id
        and user_books.status = 'read'
    )
  );

-- (3) Baza przyjmuje tyle samo znaków co formularz (2000, a nie 5000).
alter table public.reviews drop constraint if exists reviews_body_check;
alter table public.reviews
  add constraint reviews_body_check check (char_length(btrim(body)) between 20 and 2000);


-- --------------------------------------------------------------------------
-- A15. Funkcja SECURITY DEFINER handle_new_user() jest potrzebna tylko
-- triggerowi on_auth_user_created. Trigger nie sprawdza prawa EXECUTE,
-- więc odbieramy je wszystkim rolom dostępnym przez API.
-- --------------------------------------------------------------------------

revoke execute on function public.handle_new_user() from public, anon, authenticated;
