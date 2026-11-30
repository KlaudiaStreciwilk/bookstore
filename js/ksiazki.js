// ==========================================================
// ksiazki.js – wczytywanie i wyświetlanie książek
//   index.html            → książka miesiąca (skrót) + najnowsze
//   ksiazka.html          → jedna książka + przyciski półki (+ recenzje z recenzje.js)
//   ksiazka-miesiaca.html → to samo co wyżej, dla książki miesiąca
//   ksiazki.html          → używa stąd pobierzKsiazki() i kartaKsiazki()
// ==========================================================


// ---------- Wspólne ----------

// Pobiera z bazy wszystkie książki (dane potrzebne do kart)
async function pobierzKsiazki() {
  const { data, error } = await baza
    .from('books')
    .select('id, title, author, genre, year, rating, cover_url')
    .order('id');

  if (error) throw error;
  return data;
}

// Ocena po polsku, z przecinkiem: 4.8 → "★ 4,8" (pusty tekst, gdy brak oceny)
function ocenaHtml(ocena) {
  if (!ocena) return '';
  const tekst = Number(ocena).toLocaleString('pl-PL', { minimumFractionDigits: 1 });
  return `<span class="ocena" aria-label="Ocena ${tekst} na 5">★ ${tekst}</span>`;
}

// Zwraca HTML jednej karty książki
function kartaKsiazki(ksiazka) {
  return `
    <li>
      <a class="karta" href="ksiazka.html?id=${ksiazka.id}">
        <img class="okladka" src="${oczysc(ksiazka.cover_url)}" alt="Okładka książki ${oczysc(ksiazka.title)}"
             loading="lazy" width="400" height="600">
        <span class="gatunek">${oczysc(ksiazka.genre)}</span>
        <h3 class="karta-tytul">${oczysc(ksiazka.title)}</h3>
        <p class="karta-autor">${oczysc(ksiazka.author)}</p>
        ${ocenaHtml(ksiazka.rating)}
      </a>
    </li>`;
}

// Nazwa obecnego miesiąca, np. "listopad 2026"
function obecnyMiesiac() {
  return new Date().toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' });
}


// ---------- Strona główna (index.html) ----------

// Duża sekcja na górze: okładka + tytuł, autor, krótki opis, cytat
async function pokazSkrotKsiazkiMiesiaca() {
  const miejsce = document.querySelector('#ksiazka-miesiaca-skrot');

  const { data: ksiazka, error } = await baza
    .from('books')
    .select('title, author, short_description, quote, cover_url')
    .eq('is_book_of_month', true)
    .maybeSingle();

  // Brak książki miesiąca albo błąd → po prostu chowamy sekcję
  if (error || !ksiazka) {
    if (error) console.error(error);
    miejsce.closest('section').classList.add('ukryty');
    return;
  }

  miejsce.innerHTML = `
    <img class="okladka miesiac-okladka" src="${oczysc(ksiazka.cover_url)}" alt="Okładka książki ${oczysc(ksiazka.title)}"
         width="400" height="600" fetchpriority="high">
    <div class="miesiac-tekst">
      <p class="etykieta">Książka miesiąca · ${obecnyMiesiac()}</p>
      <h1 class="miesiac-tytul">${oczysc(ksiazka.title)}</h1>
      <p class="karta-autor">${oczysc(ksiazka.author)}</p>
      <p>${oczysc(ksiazka.short_description)}</p>
      <blockquote class="cytat">${oczysc(ksiazka.quote)}</blockquote>
      <a class="przycisk" href="ksiazka-miesiaca.html">Zobacz więcej</a>
    </div>`;
}

// Cztery najnowsze książki (według roku wydania)
async function pokazNajnowsze() {
  const lista = document.querySelector('#najnowsze');
  const komunikat = document.querySelector('#komunikat');

  const { data, error } = await baza
    .from('books')
    .select('id, title, author, genre, year, rating, cover_url')
    .order('year', { ascending: false })
    .limit(4);

  if (error) {
    console.error(error);
    pokazKomunikat(komunikat, 'Nie udało się wczytać książek. Spróbuj odświeżyć stronę.', 'blad');
    return;
  }
  lista.innerHTML = data.map(kartaKsiazki).join('');
  pokazKomunikat(komunikat, '');
}


// ---------- Jedna książka (ksiazka.html i ksiazka-miesiaca.html) ----------

// Odczytuje numer książki z adresu, np. ksiazka.html?id=3 → 3
function idZAdresu() {
  return Number(new URLSearchParams(window.location.search).get('id'));
}

// Wstawia na stronę okładkę, tytuł, autora, cytat i pełny opis
function wypelnijStroneKsiazki(ksiazka, czyKsiazkaMiesiaca) {
  document.title = ksiazka.title + ' – Książkarnia';

  const etykieta = czyKsiazkaMiesiaca
    ? `<p class="etykieta">Książka miesiąca · ${obecnyMiesiac()}</p>`
    : `<p class="etykieta">${oczysc(ksiazka.genre)}</p>`;

  document.querySelector('#ksiazka').innerHTML = `
    <img class="okladka" src="${oczysc(ksiazka.cover_url)}" alt="Okładka książki ${oczysc(ksiazka.title)}"
         width="400" height="600">
    <div>
      ${etykieta}
      <h1>${oczysc(ksiazka.title)}</h1>
      <p class="karta-autor">${oczysc(ksiazka.author)} · ${oczysc(ksiazka.year)} ${ocenaHtml(ksiazka.rating)}</p>
      <blockquote class="cytat">${oczysc(ksiazka.quote)}</blockquote>
      <p class="ksiazka-opis">${oczysc(ksiazka.description)}</p>
      <div id="polka"></div>
    </div>`;
}

// Pobiera jedną książkę i pokazuje ją na stronie.
// czyKsiazkaMiesiaca = true → szukamy książki miesiąca zamiast numeru z adresu
async function pokazKsiazke(czyKsiazkaMiesiaca) {
  const komunikat = document.querySelector('#komunikat');

  let zapytanie = baza.from('books').select('*');
  zapytanie = czyKsiazkaMiesiaca
    ? zapytanie.eq('is_book_of_month', true)
    : zapytanie.eq('id', idZAdresu());

  const { data: ksiazka, error } = await zapytanie.maybeSingle();

  if (error) {
    console.error(error);
    pokazKomunikat(komunikat, 'Nie udało się wczytać książki. Spróbuj odświeżyć stronę.', 'blad');
    return;
  }
  if (!ksiazka) {
    pokazKomunikat(komunikat, czyKsiazkaMiesiaca ? 'W tym miesiącu nie wybraliśmy jeszcze książki.' : 'Nie znaleziono takiej książki.');
    return;
  }

  pokazKomunikat(komunikat, '');
  wypelnijStroneKsiazki(ksiazka, czyKsiazkaMiesiaca);
  await pokazPrzyciskiPolki(ksiazka.slug);
}


// ---------- Półka: „Przeczytana” / „Chcę przeczytać” ----------

// Statusy zapisywane w tabeli user_books
const POLKI = {
  read: 'Przeczytana',
  want_to_read: 'Chcę przeczytać',
};

// Pokazuje przyciski półki (albo zachętę do zalogowania)
async function pokazPrzyciskiPolki(slug) {
  const miejsce = document.querySelector('#polka');
  const uzytkownik = await pobierzUzytkownika(); // z auth.js

  if (!uzytkownik) {
    miejsce.innerHTML = '<p><a href="logowanie.html">Zaloguj się</a>, aby dodać tę książkę na swoją półkę.</p>';
    pokazRecenzje(slug, null, null); // z recenzje.js
    return;
  }

  // Sprawdzamy, na której półce książka już jest (RLS zwróci tylko nasze wiersze)
  const { data } = await baza.from('user_books').select('status').eq('book_id', slug).maybeSingle();
  let obecnyStatus = data ? data.status : null;

  // Po jednym przycisku na każdą półkę
  miejsce.innerHTML = '<div class="przyciski-polki">' +
    Object.keys(POLKI).map(function (status) {
      return `<button class="przycisk przycisk-jasny" type="button" data-status="${status}">${POLKI[status]}</button>`;
    }).join('') +
    '</div><p id="polka-komunikat" class="komunikat" role="status"></p>';

  zaznaczPolke(obecnyStatus);
  pokazRecenzje(slug, uzytkownik, obecnyStatus); // z recenzje.js

  miejsce.querySelectorAll('[data-status]').forEach(function (przycisk) {
    przycisk.addEventListener('click', async function () {
      // Kliknięcie zaznaczonej półki zdejmuje z niej książkę
      const nowyStatus = przycisk.dataset.status === obecnyStatus ? null : przycisk.dataset.status;
      const udalo = await zapiszPolke(uzytkownik.id, slug, nowyStatus);
      if (udalo) {
        obecnyStatus = nowyStatus;
        zaznaczPolke(obecnyStatus);
        pokazRecenzje(slug, uzytkownik, obecnyStatus); // „Przeczytana” odblokowuje ocenę
      }
    });
  });
}

// Podświetla przycisk wybranej półki
function zaznaczPolke(status) {
  document.querySelectorAll('[data-status]').forEach(function (przycisk) {
    przycisk.setAttribute('aria-pressed', przycisk.dataset.status === status);
  });
}

// Zapisuje półkę w bazie (status null = książka zdjęta z półki)
async function zapiszPolke(idUzytkownika, slug, status) {
  const komunikat = document.querySelector('#polka-komunikat');

  const { error } = await baza
    .from('user_books')
    .upsert({ user_id: idUzytkownika, book_id: slug, status: status }, { onConflict: 'user_id,book_id' });

  if (error) {
    console.error(error);
    pokazKomunikat(komunikat, 'Nie udało się zapisać. Spróbuj ponownie.', 'blad');
    return false;
  }

  pokazKomunikat(komunikat, status ? 'Zapisano na półce „' + POLKI[status] + '”.' : 'Zdjęto z półki.', 'ok');
  return true;
}


// ---------- Start: uruchamiamy to, co pasuje do strony ----------

if (document.querySelector('#ksiazka-miesiaca-skrot')) pokazSkrotKsiazkiMiesiaca();
if (document.querySelector('#najnowsze')) pokazNajnowsze();

const elementKsiazki = document.querySelector('#ksiazka');
if (elementKsiazki) pokazKsiazke('miesiaca' in elementKsiazki.dataset); // data-miesiaca w HTML
