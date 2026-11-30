// ==========================================================
// main.js – rzeczy wspólne dla wszystkich stron:
// motyw jasny/ciemny, rozmiar czcionki, bezpieczny tekst.
//
// Ten plik jest wczytywany w <head> BEZ "defer", żeby motyw
// i rozmiar czcionki ustawiły się, zanim strona się pokaże
// (inaczej przez chwilę mignęłyby złe kolory).
// ==========================================================

// Nazwy pod którymi zapisujemy ustawienia w localStorage
const KLUCZ_MOTYWU = 'folio-theme';
const KLUCZ_SKALI = 'folio-font-scale';

// Dostępne rozmiary czcionki (1 = normalny)
const SKALE = [0.9, 1, 1.15, 1.3, 1.5];


// ---------- Motyw ----------

// Odczytuje zapisany motyw; domyślnie ciemny
function odczytajMotyw() {
  const zapisany = localStorage.getItem(KLUCZ_MOTYWU);
  return zapisany === 'light' ? 'light' : 'dark';
}

// Ustawia motyw na stronie i zapamiętuje wybór
function ustawMotyw(motyw) {
  document.documentElement.dataset.theme = motyw;
  localStorage.setItem(KLUCZ_MOTYWU, motyw);

  // Napis na przycisku mówi, na jaki motyw się przełączymy
  const przycisk = document.querySelector('#przycisk-motywu');
  if (przycisk) {
    przycisk.textContent = motyw === 'dark' ? '☀' : '☾';
    przycisk.setAttribute('aria-label', motyw === 'dark' ? 'Włącz jasny motyw' : 'Włącz ciemny motyw');
  }
}

// Zamienia jasny na ciemny i odwrotnie
function przelaczMotyw() {
  ustawMotyw(odczytajMotyw() === 'dark' ? 'light' : 'dark');
}


// ---------- Rozmiar czcionki ----------

// Odczytuje zapisaną skalę; jeśli coś jest nie tak – 1
function odczytajSkale() {
  const zapisana = Number(localStorage.getItem(KLUCZ_SKALI));
  return SKALE.includes(zapisana) ? zapisana : 1;
}

// Ustawia skalę (zmienna --skala w CSS) i ją zapamiętuje
function ustawSkale(skala) {
  document.documentElement.style.setProperty('--skala', skala);
  localStorage.setItem(KLUCZ_SKALI, skala);
}

// krok = +1 (większa) albo -1 (mniejsza)
function zmienSkale(krok) {
  const obecna = SKALE.indexOf(odczytajSkale());
  const nowa = obecna + krok;
  if (nowa >= 0 && nowa < SKALE.length) {
    ustawSkale(SKALE[nowa]);
  }
}


// ---------- Pomocnicze ----------

// Zamienia znaki specjalne HTML, żeby tekst z bazy
// nie mógł "wstrzyknąć" na stronę własnego kodu
function oczysc(tekst) {
  return String(tekst ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Polska odmiana po liczbie, np. odmiana(5, 'recenzja', 'recenzje', 'recenzji') → 'recenzji'
//   jedna: dla 1;  kilka: 2–4, 22–24…;  wiele: 0, 5–21, 25…
function odmiana(liczba, jedna, kilka, wiele) {
  if (liczba === 1) return jedna;
  const jednosci = liczba % 10;
  const dziesiatki = liczba % 100;
  if (jednosci >= 2 && jednosci <= 4 && (dziesiatki < 12 || dziesiatki > 14)) return kilka;
  return wiele;
}

// Pokazuje tekst w akapicie z komunikatem.
// rodzaj: 'blad' (czerwony), 'ok' (pogrubiony) albo nic
function pokazKomunikat(element, tekst, rodzaj) {
  element.textContent = tekst;
  element.className = rodzaj ? 'komunikat komunikat-' + rodzaj : 'komunikat';
}


// ---------- Start ----------

// 1) Od razu, zanim pojawi się treść strony
document.documentElement.dataset.theme = odczytajMotyw();
document.documentElement.style.setProperty('--skala', odczytajSkale());

// 2) Gdy cały HTML jest już wczytany – podpinamy przyciski
document.addEventListener('DOMContentLoaded', function () {
  ustawMotyw(odczytajMotyw()); // ustawia też napis na przycisku

  document.querySelector('#przycisk-motywu').addEventListener('click', przelaczMotyw);
  document.querySelector('#czcionka-mniejsza').addEventListener('click', function () { zmienSkale(-1); });
  document.querySelector('#czcionka-wieksza').addEventListener('click', function () { zmienSkale(1); });
});
