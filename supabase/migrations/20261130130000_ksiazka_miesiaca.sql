-- Książka miesiąca + krótkie opisy.
-- Jak użyć: Supabase -> SQL Editor -> wklej cały plik -> Run.
-- Jak zmienić książkę miesiąca później: Table Editor -> books ->
--   odznacz is_book_of_month przy starej książce, zaznacz przy nowej.

-- Krótki opis (1 zdanie) – do sekcji na stronie głównej
alter table public.books add column short_description text;

-- Czy to książka miesiąca (tak/nie)
alter table public.books add column is_book_of_month boolean not null default false;

-- Pilnuje, żeby książką miesiąca była najwyżej JEDNA książka naraz
create unique index books_jedna_ksiazka_miesiaca on public.books (is_book_of_month) where is_book_of_month;

update public.books set short_description = 'Opowieść o Dziewczynie z Bagien, która dorasta w odosobnieniu na mokradłach Karoliny Północnej.' where slug = 'gdzie-spiewaja-raki';
update public.books set short_description = 'Intymna opowieść o reintrodukcji wilków w Szkocji i próbie leczenia ludzkich traum.' where slug = 'kiedys-byly-tu-wilki';
update public.books set short_description = 'Młoda łowczyni zabija wilka, nie wiedząc, że to magiczne stworzenie, co ściąga na nią klątwę.' where slug = 'dwor-cierni-i-roz';
update public.books set short_description = 'Brutalna wojskowa akademia dla jeźdźców smoków, w której przetrwają tylko najsilniejsi.' where slug = 'fourth-wing';
update public.books set short_description = 'Epicka historia walki o władzę i najcenniejszy surowiec we wszechświecie na pustynnej planecie Arrakis.' where slug = 'diuna';
update public.books set short_description = 'Darrow, górnik z najniższej kasty na Marsie, staje na czele buntu przeciwko tyranii.' where slug = 'czerwony-swit';
update public.books set short_description = 'Osobisty, pełen emocji portret księżnej Diany widziany oczami jej młodszego brata.' where slug = 'labedzi-spiew';
update public.books set short_description = 'Fascynująca biografia Carolyn Bessette-Kennedy, która oddziela fakty od medialnych mitów.' where slug = 'byla-sobie-dziewczyna';
update public.books set short_description = 'Poruszające wspomnienia najmłodszych więźniów hitlerowskiego więzienia Pawiak.' where slug = 'dzieci-z-pawiaka';
update public.books set short_description = 'Szczegółowa analiza przyczyn upadku jednego z największych mocarstw w dziejach.' where slug = 'upadek-cesarstwa-rzymskiego';
update public.books set short_description = 'Wzruszająca opowieść o miłości, która przetrwała próbę czasu w sercu Francji.' where slug = 'romans-w-paryzu';
update public.books set short_description = 'Kontynuacja bestsellera It Ends with Us, skupiająca się na dalszych losach Lily i Atlasa.' where slug = 'it-starts-with-us';

-- Na start: książka, która była na górze starej strony głównej
update public.books set is_book_of_month = true where slug = 'gdzie-spiewaja-raki';
