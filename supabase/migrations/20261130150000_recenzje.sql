-- Recenzje z gwiazdkami + przykładowe recenzje.
-- Jak użyć: Supabase -> SQL Editor -> wklej cały plik -> Run.
--
-- Korzystamy z istniejącej tabeli "reviews" (book_id = slug książki, body = tekst).
-- Dochodzą: gwiazdki (stars) i podpis (author_name) dla przykładowych recenzji,
-- które nie należą do żadnego konta.

-- Gwiazdki od 1 do 5
alter table public.reviews add column stars smallint check (stars between 1 and 5);

-- Podpis przykładowej recenzji (prawdziwe recenzje biorą nazwę z tabeli profiles)
alter table public.reviews add column author_name text check (char_length(author_name) between 2 and 40);

-- Przykładowa recenzja nie ma właściciela, więc user_id może być pusty...
alter table public.reviews alter column user_id drop not null;
-- ...ale wtedy musi mieć podpis
alter table public.reviews add constraint reviews_ma_autora check (user_id is not null or author_name is not null);

-- Ocenić można tylko książkę z własnej półki „Przeczytane”.
-- (Wiersze bez user_id może dodać tylko administrator – np. ten plik.)
drop policy "Users add their own reviews" on public.reviews;
create policy "Users review books they have read" on public.reviews for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.user_books
      where user_books.user_id = auth.uid()
        and user_books.book_id = reviews.book_id
        and user_books.status = 'read'
    )
  );


-- Przykładowe recenzje -------------------------------------------------------
-- Podpisy są wymyślone; to dane pokazowe dla projektu.

insert into public.reviews (user_id, author_name, book_id, stars, body, created_at) values
  (null, 'Ola', 'diuna', 5, 'Wymagająca na początku, bo świat jest ogromny i pełen nowych pojęć, ale po kilkudziesięciu stronach nie mogłam się oderwać. Arrakis zostaje w głowie na długo.', now() - interval '12 days'),
  (null, 'Tomek M.', 'diuna', 4, 'Klasyka, którą warto znać. Polityka i ekologia pustyni są ciekawsze niż same bitwy. Odejmuję gwiazdkę za dłużyzny w środkowej części.', now() - interval '30 days'),
  (null, 'Kasia', 'gdzie-spiewaja-raki', 5, 'Piękne opisy przyrody i samotna, ale bardzo silna bohaterka. Wątek kryminalny trzymał mnie w napięciu do ostatnich stron.', now() - interval '5 days'),
  (null, 'Bartek', 'gdzie-spiewaja-raki', 4, 'Klimatyczna, spokojna książka na długie wieczory. Momentami przewidywalna, ale opisy mokradeł są wyjątkowe.', now() - interval '21 days'),
  (null, 'Ewa', 'fourth-wing', 5, 'Przeczytałam w dwa wieczory! Szybka akcja, smoki z charakterem i sporo humoru. Już czekam na kolejny tom.', now() - interval '3 days'),
  (null, 'Marta', 'fourth-wing', 4, 'Bardzo rozrywkowa, choć wątek romantyczny chwilami przesłania resztę. Świat akademii jeźdźców świetnie wymyślony.', now() - interval '16 days'),
  (null, 'Julia', 'dwor-cierni-i-roz', 4, 'Baśniowy klimat i ciekawa kraina Prythianu. Początek trochę się dłuży, ale druga połowa wynagradza cierpliwość.', now() - interval '9 days'),
  (null, 'Kuba R.', 'czerwony-swit', 5, 'Brutalna, szybka i bardzo emocjonalna. Jeśli lubisz Igrzyska śmierci, ta seria jest jeszcze mocniejsza.', now() - interval '14 days'),
  (null, 'Anna', 'labedzi-spiew', 5, 'Bardzo osobiste wspomnienia, pisane z ogromną czułością. Diana pokazana jako siostra, a nie ikona z okładek gazet.', now() - interval '7 days'),
  (null, 'Paweł', 'kiedys-byly-tu-wilki', 4, 'Poruszająca opowieść o ludziach i naturze. Trudne tematy, ale napisana pięknie i z wyczuciem.', now() - interval '25 days'),
  (null, 'Ela', 'dzieci-z-pawiaka', 5, 'Trudna, ale ważna lektura. Relacje najmłodszych więźniów zostają w pamięci na długo. Polecam każdemu.', now() - interval '11 days'),
  (null, 'Grzegorz', 'upadek-cesarstwa-rzymskiego', 4, 'Rzetelna i przystępnie napisana. Sporo nazw i dat, ale autor dobrze tłumaczy przyczyny i skutki.', now() - interval '40 days'),
  (null, 'Zuza', 'romans-w-paryzu', 3, 'Lekka i przyjemna na wakacje, choć bez większych zaskoczeń. Paryż opisany bardzo klimatycznie.', now() - interval '18 days'),
  (null, 'Natalia', 'it-starts-with-us', 4, 'Dobra kontynuacja, spokojniejsza niż pierwsza część. Lily i Atlas to para, której się kibicuje.', now() - interval '6 days'),
  (null, 'Monika', 'byla-sobie-dziewczyna', 4, 'Ciekawa biografia, która dobrze oddziela fakty od plotek. Momentami za dużo szczegółów o modzie, ale czyta się szybko.', now() - interval '20 days');
