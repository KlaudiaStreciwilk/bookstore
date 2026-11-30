-- Oceny książek (od 1,0 do 5,0) – do filtrowania i sortowania na stronie Książki.
-- Jak użyć: Supabase -> SQL Editor -> wklej cały plik -> Run.

alter table public.books add column rating numeric(2,1) check (rating between 1 and 5);

update public.books set rating = 4.8 where slug = 'gdzie-spiewaja-raki';
update public.books set rating = 4.4 where slug = 'kiedys-byly-tu-wilki';
update public.books set rating = 4.7 where slug = 'dwor-cierni-i-roz';
update public.books set rating = 4.9 where slug = 'fourth-wing';
update public.books set rating = 4.9 where slug = 'diuna';
update public.books set rating = 4.6 where slug = 'czerwony-swit';
update public.books set rating = 4.7 where slug = 'labedzi-spiew';
update public.books set rating = 4.6 where slug = 'byla-sobie-dziewczyna';
update public.books set rating = 4.5 where slug = 'dzieci-z-pawiaka';
update public.books set rating = 4.6 where slug = 'upadek-cesarstwa-rzymskiego';
update public.books set rating = 4.1 where slug = 'romans-w-paryzu';
update public.books set rating = 4.6 where slug = 'it-starts-with-us';
