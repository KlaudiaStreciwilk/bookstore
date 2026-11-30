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
/js/main.js        – motyw jasny/ciemny, rozmiar czcionki, funkcje pomocnicze
/js/nawigacja.js   – podświetlenie aktywnej strony w menu, przycisk ☰ (po lewej) na telefonie
/js/supabase.js    – połączenie z Supabase (publiczny klucz anon)
/js/auth.js        – logowanie, rejestracja, wylogowanie, przyciski w nagłówku
/js/ksiazki.js     – karty książek, książka miesiąca, strona książki, przyciski półki
/js/filtry.js      – wyszukiwanie, filtr gatunku i oceny, sortowanie (strona ksiazki.html)
/js/recenzje.js    – recenzje: średnia gwiazdek, lista, formularz oceny (strona książki, panel)
/js/panel.js       – panel użytkownika
/img/logo.webp     – kot z logo (kolor nadaje CSS)
/img/okladki/      – okładki .webp (adres każdej jest w tabeli books)
/supabase/         – tabele i uprawnienia (RLS) bazy danych
```

## Kolejność skryptów na każdej stronie
1. `main.js` – w `<head>` bez `defer`, żeby motyw ustawił się przed pokazaniem strony
2. `nawigacja.js` → supabase-js z CDN → `supabase.js` → `auth.js` → skrypt danej strony (wszystkie z `defer`)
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
