// ==========================================================
// nawigacja.js – górny pasek:
//   1) podświetla link do strony, na której jesteśmy
//   2) na telefonie przycisk ☰ pokazuje / chowa menu
// ==========================================================


// Zaznacza w menu link do obecnej strony (aria-current="page").
// CSS koloruje taki link na złoto.
function zaznaczAktywnyLink() {
  // Nazwa pliku z adresu, np. "/ksiazki.html" → "ksiazki.html"; sam "/" to strona główna
  const obecnyPlik = window.location.pathname.split('/').pop() || 'index.html';

  document.querySelectorAll('.menu-linki a').forEach(function (link) {
    if (link.getAttribute('href') === obecnyPlik) {
      link.setAttribute('aria-current', 'page');
    }
  });
}

// Otwiera albo zamyka menu na telefonie
function przelaczMenu() {
  const przycisk = document.querySelector('#przycisk-menu');
  const otwarte = przycisk.getAttribute('aria-expanded') === 'true';

  przycisk.setAttribute('aria-expanded', !otwarte);
  przycisk.textContent = otwarte ? '☰' : '✕';
  document.querySelector('#menu-rozwijane').classList.toggle('otwarte', !otwarte);
}

// Zamyka menu klawiszem Esc (wygodne przy obsłudze klawiaturą)
function zamknijMenuEsc(zdarzenie) {
  const przycisk = document.querySelector('#przycisk-menu');
  if (zdarzenie.key === 'Escape' && przycisk.getAttribute('aria-expanded') === 'true') {
    przelaczMenu();
    przycisk.focus();
  }
}


// ---------- Start ----------

zaznaczAktywnyLink();
document.querySelector('#przycisk-menu').addEventListener('click', przelaczMenu);
document.addEventListener('keydown', zamknijMenuEsc);
