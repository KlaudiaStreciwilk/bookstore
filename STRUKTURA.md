# Struktura projektu Folio

Next.js 16 (App Router) + React 19 + TypeScript + Tailwind 4. Logowanie i dane użytkowników: Supabase.
Katalog książek to na razie dane testowe (`lib/dane/mock.ts`).

Zasady:
- Foldery mają polskie nazwy bez polskich znaków; nazwy plików zostały angielskie (zgadzają się z nazwami komponentów i funkcji).
- Import zawsze przez alias `@/`, np. `import { BookCover } from '@/components/katalog/book-cover'`.
- `components/` to wygląd (komponenty React), `lib/` to logika i dane (bez JSX).

## Drzewko

```
folio-book-platform/
├── app/                        — strony i adresy URL (nazwy folderów = adresy, NIE zmieniać)
│   ├── layout.tsx              — główny szkielet każdej strony (czcionki, motyw, providery)
│   ├── page.tsx                — strona główna "/"
│   ├── globals.css             — tylko importuje style z app/style/ (w ustalonej kolejności)
│   ├── style/                  — wszystkie style CSS, podzielone według obszarów (numer = kolejność)
│   ├── (auth)/                 — /logowanie, /rejestracja, /reset-hasla, /nowe-haslo (wspólny układ z pokazem okładek)
│   ├── auth/callback/          — powrót z linku w mailu Supabase (adres wpisany w Supabase, nie zmieniać)
│   ├── ksiazka/[slug]/         — pełna strona jednej książki /ksiazka/...
│   ├── @modal/                 — ta sama książka otwarta jako okno nad stroną (przechwycenie trasy)
│   ├── panel/                  — panel użytkownika: podsumowanie, półki, ulubione, oceny, recenzje, ustawienia
│   └── api/                    — publiczne API: /api/ksiazki, /api/recenzje, /api/health
│
├── components/                 — komponenty React (wygląd)
│   ├── ui/                     — komponenty bazowe shadcn (tu shadcn dodaje nowe)
│   ├── uklad/                  — elementy na każdej stronie: nagłówek, stopka, logo, przełącznik motywu, rozmiar czcionki
│   ├── wspolne/                — małe klocki używane w wielu miejscach: gwiazdki oceny, avatar
│   ├── dekoracje/              — świece, listy, pióro, śpiący kot
│   ├── animacje/               — animacje (fade-in, stagger, ustawienia sprężyn, provider ruchu)
│   ├── dostawcy/               — globalne providery: ulubione, powiadomienia (toasty)
│   ├── formularze/             — wspólne pole formularza i hook useAuthForm (logowanie, recenzje, ustawienia)
│   ├── strona_glowna/          — sekcje strony głównej: hero, polecane w miesiącu, książka tygodnia
│   ├── katalog/                — katalog: karta i okładka książki, filtry, siatka, stan katalogu
│   ├── ksiazka/                — otwarta książka: modal, widok, kontrolki (ocena/półka/ulubione), recenzje
│   ├── logowanie/              — formularze logowania, rejestracji, resetu i zmiany hasła, menu użytkownika
│   └── panel/                  — elementy panelu: nawigacja, wyszukiwarka, cel czytelniczy, formularze ustawień
│
├── lib/                        — logika i dane (bez wyglądu)
│   ├── utils.ts                — funkcja cn() do łączenia klas (shadcn)
│   ├── api/                    — wspólne narzędzia endpointów API (odpowiedzi JSON, limit żądań)
│   ├── baza_danych/            — połączenie z Supabase: konfiguracja, klient serwerowy, odświeżanie sesji
│   ├── bezpieczenstwo/         — nagłówek CSP (nonce) i limit żądań (rate limit)
│   ├── dane/                   — dane książek (mock), funkcje getBooks()/getBookBySlug()…, typy Book itd.
│   ├── hooki/                  — hooki React: ulubione, media query
│   ├── logowanie/              — akcje logowania/rejestracji (Server Actions), sesja, walidacja, typy użytkownika
│   ├── panel/                  — logika panelu: akcje, odczyt danych z bazy, formatowanie, rekomendacje, walidacja
│   └── wyglad/                 — motyw jasny/ciemny i skala czcionki (skrypty uruchamiane przed renderem)
│
├── public/                     — pliki statyczne: ikony, logo, okladki/, textures/ (drewno półek)
├── supabase/                   — konfiguracja i migracje bazy danych (tabele, uprawnienia)
├── e2e/                        — testy end-to-end Playwright (pnpm test:e2e)
├── scripts/                    — check-layout.mjs: sprawdzanie układu na wielu ekranach (pnpm check:layout)
└── proxy.ts                    — uruchamiane przed każdym żądaniem: limit żądań, CSP, odświeżenie sesji
```

### Pliki stylów (`app/style/`)

Kolejność ma znaczenie: późniejszy plik nadpisuje wcześniejszy. Nowy plik dopisz z kolejnym numerem w `globals.css`.

| Plik | Co w nim jest |
|---|---|
| 01_motyw | kolory obu motywów (zmienne `--bg`, `--ink`, `--accent`…), tokeny Tailwind |
| 02_podstawy | reset, czcionki, linki, fokus, `.page-shell`, drewno półek |
| 03_naglowek | nagłówek, nawigacja, menu użytkownika |
| 04_hero | sekcja hero na stronie głównej |
| 05_okladki_i_karty | okładki i karty książek na półkach |
| 06_polecane_miesiaca, 07_ksiazka_tygodnia | sekcje strony głównej |
| 08_katalog | filtry i siatka katalogu |
| 09_stopka | stopka |
| 10_logowanie | strony logowania i rejestracji |
| 11_otwarta_ksiazka, 14_otwarta_ksiazka_animacja | modal/strona książki i animacja kartkowania |
| 12_przelacznik_motywu, 15_rozmiar_czcionki | przyciski motywu i A−/A+ |
| 13_dekoracje | świece, kot, pióro i ich rozmieszczenie |
| 16_responsywnosc | wersje na telefony i tablety (strona główna, nagłówek, katalog, logowanie, książka) |
| 17_powiadomienia, 18_avatary | toasty, avatary |
| 19_panel | panel, recenzje, oceny na stronie książki (razem z wersją mobilną panelu) |

## Gdzie szukać…

| Czego szukasz | Gdzie |
|---|---|
| logowanie, rejestracja, reset hasła (wygląd) | `components/logowanie/`, strony w `app/(auth)/` |
| logowanie (logika, sesja, kto jest zalogowany) | `lib/logowanie/actions.ts`, `lib/logowanie/session.ts` |
| walidacja formularzy | `lib/logowanie/validation.ts`, `lib/panel/validation.ts` |
| połączenie z bazą danych | `lib/baza_danych/server.ts`, ustawienia w `lib/baza_danych/config.ts` i `.env.local` |
| tabele i uprawnienia w bazie | `supabase/migrations/` |
| lista książek, dodanie nowej książki | `lib/dane/mock.ts` (okładka do `public/okladki/`) |
| typ `Book` i pokrewne | `lib/dane/types.ts` |
| style i kolory | kolory: `app/style/01_motyw.css`; reszta w `app/style/` według tabeli wyżej |
| motyw jasny/ciemny | `lib/wyglad/theme.ts`, przycisk `components/uklad/theme-toggle.tsx` |
| nagłówek, stopka, logo | `components/uklad/` |
| strona główna | `app/page.tsx`, sekcje w `components/strona_glowna/` |
| katalog i filtry | `components/katalog/` (stan filtrów: `catalog-provider.tsx`) |
| otwarta książka (okno i strona) | `components/ksiazka/`, trasy `app/ksiazka/` i `app/@modal/` |
| ulubione | `components/dostawcy/favorites-provider.tsx`, `lib/hooki/use-favorites.ts` |
| oceny, półki, recenzje (zapis) | `lib/panel/actions.ts` |
| oceny, półki, recenzje (odczyt) | `lib/panel/data.ts` |
| panel użytkownika | strony `app/panel/`, komponenty `components/panel/` |
| powiadomienia (toasty) | `components/dostawcy/toast-provider.tsx` |
| API | `app/api/`, wspólne narzędzia `lib/api/http.ts` |
| bezpieczeństwo (CSP, limit żądań) | `proxy.ts`, `lib/bezpieczenstwo/` |
| nagłówki HTTP | `next.config.mjs` |
| testy | `e2e/panel.spec.ts`, konfiguracja `playwright.config.ts` |
