# Książkarnia – mapa projektu

Zwykły HTML, CSS i JavaScript. Bez frameworków, bez npm, bez budowania.
Konta i półki użytkowników oraz lista książek są w Supabase.

```
/index.html             – strona główna: książka miesiąca + najnowsze książki
/ksiazki.html           – wszystkie książki z wyszukiwaniem, gatunkami, oceną i sortowaniem
/ksiazka.html           – jedna książka (ksiazka.html?id=3)
/ksiazka-miesiaca.html  – pełny opis książki miesiąca
/logowanie.html    – logowanie i rejestracja
/panel.html        – panel: „Przeczytane” i „Chcę przeczytać”
/css/style.css     – wszystkie style (kolory na górze pliku)
/css/czcionki.css  – czcionki z folderu /fonts (bez Google Fonts)
/fonts/            – pliki czcionek .woff2 + licencje OFL
/js/main.js        – motyw jasny/ciemny, rozmiar czcionki, funkcje pomocnicze
/js/nawigacja.js   – podświetlenie aktywnej strony w menu, przycisk ☰ (po lewej) na telefonie
/js/supabase.js    – połączenie z Supabase (publiczny klucz anon; localhost → lokalna baza)
/js/vendor/        – biblioteka supabase-js 2.120.0 (przypięta wersja, sprawdzana atrybutem integrity)
/js/auth.js        – logowanie, rejestracja, wylogowanie, przyciski w nagłówku
/js/ksiazki.js     – karty książek, książka miesiąca, strona książki, przyciski półki
/js/filtry.js      – wyszukiwanie, filtr gatunku i oceny, sortowanie (strona ksiazki.html)
/js/recenzje.js    – recenzje: średnia gwiazdek, lista, formularz oceny (strona książki, panel)
/js/panel.js       – panel użytkownika
/img/logo.webp     – kot z logo (kolor nadaje CSS)
/img/okladki/      – okładki .webp (adres każdej jest w tabeli books)
/supabase/         – tabele i uprawnienia (RLS) bazy danych
/serwer/nginx.conf – konfiguracja serwera: nagłówki bezpieczeństwa, limit żądań, ukryte pliki
/testy/            – automatyczne testy bezpieczeństwa (API Supabase i serwer)
/.github/workflows/ – uruchamianie testów bezpieczeństwa przy każdym pushu
```

## Kolejność skryptów na każdej stronie
1. `main.js` – w `<head>` bez `defer`, żeby motyw ustawił się przed pokazaniem strony
2. `nawigacja.js` → `vendor/supabase-js-2.120.0.min.js` → `supabase.js` → `auth.js` → skrypt danej strony (wszystkie z `defer`)
3. Na `ksiazki.html` po `ksiazki.js` jest jeszcze `filtry.js` (korzysta z funkcji z `ksiazki.js`)

## Nagłówek i stopka
Są wpisane w każdym pliku HTML osobno (tak samo). Zmieniasz link w menu → zmień go we wszystkich 6 plikach.

## Tabele w bazie
| Tabela | Co trzyma | Kto może |
|---|---|---|
| `books` | książki: tytuł, autor, gatunek, rok, ocena (`rating`, 1–5), opis, krótki opis, cytat, `cover_url`, `is_book_of_month` | czytać: każdy; zmieniać: tylko Ty w panelu Supabase |
| `user_books` | `book_id` (= `slug` książki) i `status`: `read` / `want_to_read` | każdy tylko swoje wiersze |
| `reviews` | recenzje: `book_id` (= slug), `stars` (1–5), `body` (tekst), `user_id` albo `author_name` (przykładowe) | czytać: każdy; dodać: tylko właściciel i tylko książkę z półki „Przeczytane” |
| `profiles` | nazwa użytkownika (tworzona automatycznie przy rejestracji) | czytać: każdy; zmieniać: właściciel |

## Jak zmienić książkę miesiąca
Supabase → Table Editor → `books`: odznacz `is_book_of_month` przy obecnej, zaznacz przy nowej.
Baza nie pozwoli zaznaczyć dwóch naraz.

## Jak dodać nową książkę
1. Wrzuć okładkę do `img/okladki/` (format .webp, szerokość do 400 px).
2. W Supabase → Table Editor → `books` → Insert row. Wpisz kolejne `id`, `slug`
   (małe litery i myślniki), tytuł, autora, gatunek, rok, ocenę (np. 4.6), opis, krótki opis, cytat
   i `cover_url`, np. `img/okladki/nowa.webp`. Nowy gatunek sam pojawi się w filtrach.

## Bezpieczeństwo – o czym pamiętać przy zmianach
- **Nowy skrypt lub styl:** tylko jako plik w `js/` lub `css/` – CSP blokuje kod inline i pliki z innych serwerów.
  Nowy adres API trzeba dopisać do `connect-src` w CSP (`<meta>` w 6 plikach HTML i `serwer/nginx.conf`).
- **Aktualizacja supabase-js:** podmień plik w `js/vendor/` i przelicz `integrity` w 6 plikach HTML:
  `openssl dgst -sha384 -binary plik.js | openssl base64 -A`.
- **Zmiany w bazie:** tylko nową migracją w `supabase/migrations/`; nowa tabela = od razu RLS i GRANT na konkretne kolumny.
- **Przed pushem:** `cd testy; node test-bezpieczenstwa.mjs; node test-serwera.mjs` (to samo robi CI).

## Uruchomienie lokalne
```
npx supabase start                 # baza, API i Studio (http://127.0.0.1:54323)
npx supabase migration up          # nowe migracje
docker run -d --name ksiazkarnia -p 8080:80 -v "${PWD}:/usr/share/nginx/html:ro" -v "${PWD}/serwer/nginx.conf:/etc/nginx/conf.d/default.conf:ro" nginx:alpine
```
Maile z kodem potwierdzającym (lokalnie): http://127.0.0.1:54324
