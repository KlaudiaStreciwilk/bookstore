// ==========================================================
// filtry.js – strona ksiazki.html:
// wyszukiwanie, filtr gatunku i oceny, sortowanie, licznik wyników.
//
// Książki pobieramy z bazy RAZ. Potem przy każdej zmianie
// filtrów zwykłym filter() i sort() wybieramy, co pokazać.
// Korzysta z pobierzKsiazki() i kartaKsiazki() z ksiazki.js.
// ==========================================================

// Wszystkie książki z bazy (wypełniane na starcie)
let wszystkieKsiazki = [];

// Obecne ustawienia filtrów
const filtry = {
  szukaj: '',        // wpisany tekst
  gatunek: '',       // '' = wszystkie gatunki
  minOcena: 0,       // 0 = każda ocena, np. 4.5 = tylko 4,5 i więcej
  sortowanie: 'tytul',
};


// ---------- Pomocnicze ----------

// "Śląsk" → "slask": małe litery i bez polskich znaków,
// żeby wyszukiwanie działało niezależnie od tego, jak ktoś pisze
function uprosc(tekst) {
  return tekst
    .toLowerCase()
    .normalize('NFD')                   // "ą" → "a" + ogonek
    .replace(/[̀-ͯ]/g, '')    // usuwa ogonki i kreski
    .replaceAll('ł', 'l');              // "ł" nie ma ogonka, więc osobno
}

// Ostatnie słowo z "Frank Herbert" → "Herbert"
function nazwisko(autor) {
  return autor.split(' ').pop();
}

// Poprawna odmiana: 1 książkę, 2 książki, 5 książek
function odmianaKsiazek(liczba) {
  if (liczba === 1) return 'książkę';
  const jednosci = liczba % 10;
  const dziesiatki = liczba % 100;
  if (jednosci >= 2 && jednosci <= 4 && (dziesiatki < 12 || dziesiatki > 14)) return 'książki';
  return 'książek';
}


// ---------- Filtrowanie i sortowanie ----------

// Czy książka pasuje do wszystkich ustawionych filtrów?
function pasuje(ksiazka) {
  const fraza = uprosc(filtry.szukaj.trim());
  const pasujeTekst = uprosc(ksiazka.title).includes(fraza) || uprosc(ksiazka.author).includes(fraza);
  const pasujeGatunek = filtry.gatunek === '' || ksiazka.genre === filtry.gatunek;
  const pasujeOcena = (ksiazka.rating || 0) >= filtry.minOcena; // brak oceny liczymy jak 0
  return pasujeTekst && pasujeGatunek && pasujeOcena;
}

// Porównuje dwie książki według wybranego sortowania
function porownaj(a, b) {
  if (filtry.sortowanie === 'autor') return nazwisko(a.author).localeCompare(nazwisko(b.author), 'pl');
  if (filtry.sortowanie === 'najnowsze') return b.year - a.year;
  if (filtry.sortowanie === 'ocena') {
    // Najpierw wyższa ocena; przy równej ocenie – alfabetycznie po tytule
    return (b.rating || 0) - (a.rating || 0) || a.title.localeCompare(b.title, 'pl');
  }
  return a.title.localeCompare(b.title, 'pl'); // 'tytul'
}

// Odświeża listę, licznik i komunikat „nic nie znaleziono”
function pokazWyniki() {
  const wyniki = wszystkieKsiazki.filter(pasuje).sort(porownaj);

  document.querySelector('#lista-ksiazek').innerHTML = wyniki.map(kartaKsiazki).join('');
  document.querySelector('#licznik').textContent =
    'Znaleziono: ' + wyniki.length + ' ' + odmianaKsiazek(wyniki.length);
  document.querySelector('#brak-wynikow').classList.toggle('ukryty', wyniki.length > 0);
}


// ---------- Pigułki gatunków ----------

// Tworzy przyciski: „Wszystkie” + każdy gatunek z bazy (bez powtórzeń, A–Z)
function zbudujPigulki() {
  const gatunki = [...new Set(wszystkieKsiazki.map(function (k) { return k.genre; }))]
    .sort(function (a, b) { return a.localeCompare(b, 'pl'); });

  document.querySelector('#pigulki').innerHTML = ['', ...gatunki].map(function (gatunek) {
    return `<button class="pigulka" type="button" data-gatunek="${oczysc(gatunek)}">${gatunek ? oczysc(gatunek) : 'Wszystkie'}</button>`;
  }).join('');

  zaznaczPigulke();
}

// Podświetla pigułkę wybranego gatunku
function zaznaczPigulke() {
  document.querySelectorAll('.pigulka').forEach(function (pigulka) {
    pigulka.setAttribute('aria-pressed', pigulka.dataset.gatunek === filtry.gatunek);
  });
}


// ---------- Obsługa kontrolek ----------

// Przywraca filtry do ustawień początkowych
function wyczyscFiltry() {
  filtry.szukaj = '';
  filtry.gatunek = '';
  filtry.minOcena = 0;
  filtry.sortowanie = 'tytul';

  document.querySelector('#szukaj').value = '';
  document.querySelector('#ocena').value = '0';
  document.querySelector('#sortowanie').value = 'tytul';
  zaznaczPigulke();
  pokazWyniki();
}

// Podpina zdarzenia do pola, listy i przycisków
function podlaczKontrolki() {
  // "input" = przy każdym wpisanym znaku, wynik od razu
  document.querySelector('#szukaj').addEventListener('input', function (zdarzenie) {
    filtry.szukaj = zdarzenie.target.value;
    pokazWyniki();
  });

  // Wartość z listy to tekst ("4.5"), więc zamieniamy ją na liczbę
  document.querySelector('#ocena').addEventListener('change', function (zdarzenie) {
    filtry.minOcena = Number(zdarzenie.target.value);
    pokazWyniki();
  });

  document.querySelector('#sortowanie').addEventListener('change', function (zdarzenie) {
    filtry.sortowanie = zdarzenie.target.value;
    pokazWyniki();
  });

  // Jedno nasłuchiwanie na wszystkie pigułki
  document.querySelector('#pigulki').addEventListener('click', function (zdarzenie) {
    const pigulka = zdarzenie.target.closest('.pigulka');
    if (!pigulka) return;
    filtry.gatunek = pigulka.dataset.gatunek;
    zaznaczPigulke();
    pokazWyniki();
  });

  // Oba przyciski „Wyczyść filtry” (pod filtrami i w komunikacie „nic nie znaleziono”)
  document.querySelectorAll('[data-wyczysc]').forEach(function (przycisk) {
    przycisk.addEventListener('click', wyczyscFiltry);
  });
}


// ---------- Start ----------

async function startFiltrow() {
  const komunikat = document.querySelector('#komunikat');
  try {
    wszystkieKsiazki = await pobierzKsiazki(); // z ksiazki.js
  } catch (blad) {
    console.error(blad);
    pokazKomunikat(komunikat, 'Nie udało się wczytać książek. Spróbuj odświeżyć stronę.', 'blad');
    return;
  }

  pokazKomunikat(komunikat, '');
  zbudujPigulki();
  podlaczKontrolki();
  pokazWyniki();
}

startFiltrow();
