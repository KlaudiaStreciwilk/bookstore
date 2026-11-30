-- Tabela z książkami (wcześniej były zapisane w kodzie, w lib/dane/mock.ts).
-- Jak użyć: Supabase -> SQL Editor -> wklej cały plik -> Run.

create table public.books (
  id int primary key,
  slug text not null unique,          -- krótka nazwa, np. 'diuna'; zapisywana w user_books.book_id
  title text not null,
  author text not null,
  genre text,
  year int,
  description text not null,
  quote text,
  cover_url text                      -- adres okładki, np. 'img/okladki/diuna.webp'
);

-- RLS: każdy (także niezalogowany) może czytać książki,
-- nikt nie może ich zmieniać przez stronę (tylko Ty w panelu Supabase).
alter table public.books enable row level security;
create policy "Książki są publiczne" on public.books for select to anon, authenticated using (true);
grant select on public.books to anon, authenticated;

insert into public.books (id, slug, title, author, genre, year, description, quote, cover_url) values
  (1, 'gdzie-spiewaja-raki', 'Gdzie śpiewają raki', 'Delia Owens', 'Powieść', 2018, 'Kya Clark przez lata żyje samotnie na bagnach, ucząc się praw natury. Gdy w miasteczku zostaje odnalezione ciało lokalnego przystojniaka, podejrzana społeczność natychmiast oskarża zamkniętą w sobie dziewczynę. To wzruszająca historia o samotności, miłości oraz tajemnicy morderstwa.', 'Gdzie śpiewają raki, tam żyją stworzenia naprawdę dzikie.', 'img/okladki/gdzie-spiewaja-raki.webp'),
  (2, 'kiedys-byly-tu-wilki', 'Kiedyś były tu wilki', 'Charlotte McConaghy', 'Powieść', 2021, 'Inti Flynn przybywa do Szkocji, aby stanąć na czele projektu wprowadzenia wilków do tamtejszych lasów. Kiedy lokalny rolnik zostaje znaleziony martwy, mieszkańcy obwiniają drapieżniki, a Inti robi wszystko, by ochronić zwierzęta i odkryć prawdę.', 'Ludzie nie są zdolni do takiej miłości jak wilki – czystej i pozbawionej okrucieństwa.', 'img/okladki/kiedys-byly-tu-wilki.webp'),
  (3, 'dwor-cierni-i-roz', 'Dwór cierni i róż', 'Sarah J. Maas', 'Fantastyka', 2015, 'Feyre trafia do magicznej i niebezpiecznej krainy Prythianu jako kara za zabicie Fae. W dworze swojego porywacza, Tamlina, odkrywa, że krainie grozi starożytne zło, a granica między nienawiścią a miłością staje się niezwykle cienka.', 'Nie lękaj się, Feyre. Jesteś moja i nikt cię nie skrzywdzi.', 'img/okladki/dwor-cierni-i-roz.webp'),
  (4, 'fourth-wing', 'Fourth Wing. Czwarte skrzydło', 'Rebecca Yarros', 'Fantastyka', 2023, 'Violet Sorrengail miała trafić do spokojnego Kwadrantu Pisarzy, jednak matka nakazuje jej dołączyć do niebezpiecznego Kwadrantu Jeźdźców Smoków. Dziewczyna musi stawić czoła rywalom, groźnym próbom i smokom, które nie znoszą słabości.', 'Smok bez swojego jeźdźca jest tragedią. Jeździec bez swojego smoka jest niczym.', 'img/okladki/fourth-wing.webp'),
  (5, 'diuna', 'Diuna', 'Frank Herbert', 'Science fiction', 1965, 'Młody Paul Atryda przybywa na nieprzyjazną planetę Arrakis, jedyne źródło przyprawy – melanżu. Po zdradzie ze strony rodu Harkonnenów Paul musi połączyć siły z rdzennymi mieszkańcami pustyni, aby odzyskać dziedzictwo i spełnić swoje przeznaczenie.', 'Nie wolno się bać. Strach zabija duszę.', 'img/okladki/diuna.webp'),
  (6, 'czerwony-swit', 'Czerwony świt', 'Pierce Brown', 'Science fiction', 2014, 'W zhierarchizowanym społeczeństwie przyszłości Darrow należy do Czerwonych – kasty niewolników pracujących pod ziemią. Po osobistej tragedii przechodzi przemianę i przenika do najwyższej kasty Złotych, aby rozbić system od środka.', 'Żyłem dla miłości, a teraz dla niej zginę.', 'img/okladki/czerwony-swit.webp'),
  (7, 'labedzi-spiew', 'Łabędzi śpiew. Diana, moja siostra', 'Charles Spencer', 'Biografia', 2026, 'Charles Spencer powraca do dzieciństwa w Park House i Althorp House, odsłaniając kulisy relacji z siostrą, zanim stała się ikoną popkultury. Wspomina okres jej dorastania, małżeństwa z księciem Karolem oraz tragiczny tydzień po jej śmierci w 1997 roku. To czułe pożegnanie i próba przedstawienia prawdziwej Diany, z daleka od nagłówków tabloidów.', 'Kiedy ktoś pyta mnie, jak to było dorastać u boku Diany, moją pierwszą myślą jest zawsze: «Ale ja nie wiem, jak to jest z nią nie dorastać…»', 'img/okladki/labedzi-spiew.webp'),
  (8, 'byla-sobie-dziewczyna', 'Była sobie dziewczyna. Poruszająca historia Carolyn Bessette-Kennedy', 'Elizabeth Beller', 'Biografia', 2024, 'Elizabeth Beller przybliża postać Carolyn Bessette-Kennedy – ikony stylu i żony Johna F. Kennedy''ego Jr. Opierając się na relacjach bliskich i współpracowników, autorka ukazuje ją nie tylko jako obiekt zainteresowania tabloidów, lecz jako ambitną, inteligentną kobietę robiącą karierę w domu mody Calvin Klein, płacącą wysoką cenę za życie w błysku fleszy.', 'Za ikoną stylu kryła się kobieta. Za legendą – prawda.', 'img/okladki/byla-sobie-dziewczyna.webp'),
  (9, 'dzieci-z-pawiaka', 'Dzieci z Pawiaka', 'Sylwia Winnik', 'Historia', 2020, 'Autorka przedstawia wstrząsające relacje dzieci, które w czasie II wojny światowej trafiły do warszawskiego Pawiaka. To świadectwo cierpienia, strachu, ale i niezwykłej woli przetrwania najmłodszych ofiar wojny.', 'Pamięć o nich to nasz obowiązek wobec historii.', 'img/okladki/dzieci-z-pawiaka.webp'),
  (10, 'upadek-cesarstwa-rzymskiego', 'Upadek Cesarstwa Rzymskiego', 'Peter Heather', 'Historia', 2005, 'Wybitny historyk Peter Heather przedstawia nowe spojrzenie na przyczyny upadku Zachodniego Cesarstwa Rzymskiego, kładąc nacisk na wędrówki ludów, napór barbarzyńców oraz kryzysy wewnętrzne imperium.', 'Rzym nie upadł w jeden dzień, ale proces ten zmienił oblicze Europy na zawsze.', 'img/okladki/upadek-cesarstwa-rzymskiego.webp'),
  (11, 'romans-w-paryzu', 'Romans w Paryżu', 'Fiona Schneider', 'Romans', 2021, 'Główna bohaterka wyrusza do Paryża, aby odnaleźć ślady z przeszłości swojej rodziny. Na miejscu spotyka człowieka, który odmienia jej spojrzenie na świat i pomaga odkryć sekrety ukrywane przez dekady.', 'Paryż zawsze jest dobrym pomysłem na nowy początek.', 'img/okladki/romans-w-paryzu.webp'),
  (12, 'it-starts-with-us', 'It Starts with Us', 'Colleen Hoover', 'Romans', 2022, 'Lily po rozwodzie próbuje poukładać swoje życie na nowo. Gdy przypadkowo spotyka swoją młodzieńczą miłość, Atlasa, pojawia się szansa na szczęście, jednak cień przeszłości i zazdrość byłego męża stawiają ich relację pod znakiem zapytania.', 'Każde zakończenie może być nowym początkiem.', 'img/okladki/it-starts-with-us.webp');
