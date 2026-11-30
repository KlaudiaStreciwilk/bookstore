// ==========================================================
// panel.js – panel użytkownika: dwie półki
//   „Przeczytane”      (status 'read')
//   „Chcę przeczytać”  (status 'want_to_read')
// ==========================================================


// Pobiera książki z półek zalogowanej osoby.
// Krok 1: z user_books bierzemy slug i status (RLS zwraca tylko nasze wiersze).
// Krok 2: z books bierzemy tytuły i okładki tych książek.
async function pobierzPolki() {
  const { data: wpisy, error } = await baza
    .from('user_books')
    .select('book_id, status')
    .in('status', ['read', 'want_to_read'])
    .order('updated_at', { ascending: false });

  if (error) throw error;
  if (wpisy.length === 0) return [];

  const slugi = wpisy.map(function (wpis) { return wpis.book_id; });
  const { data: ksiazki, error: blad } = await baza
    .from('books')
    .select('id, slug, title, author, cover_url')
    .in('slug', slugi);

  if (blad) throw blad;

  // Łączymy: do każdego wpisu dokładamy dane jego książki
  return wpisy
    .map(function (wpis) {
      const ksiazka = ksiazki.find(function (k) { return k.slug === wpis.book_id; });
      return ksiazka ? { ...ksiazka, status: wpis.status } : null;
    })
    .filter(Boolean); // pomijamy książki, których nie ma już w bazie
}

// Zwraca HTML jednej pozycji na liście
function pozycjaPolki(ksiazka) {
  return `
    <li class="pozycja">
      <img src="${oczysc(ksiazka.cover_url)}" alt="" loading="lazy" width="56" height="84">
      <div class="pozycja-tekst">
        <a href="ksiazka.html?id=${ksiazka.id}">${oczysc(ksiazka.title)}</a>
        <p>${oczysc(ksiazka.author)}</p>
      </div>
      <button class="przycisk przycisk-jasny" type="button" data-usun="${oczysc(ksiazka.slug)}"
              aria-label="Usuń z półki: ${oczysc(ksiazka.title)}">Usuń</button>
    </li>`;
}

// Wypełnia jedną listę (albo pisze, że jest pusta)
function wypelnijListe(selektor, ksiazki) {
  const lista = document.querySelector(selektor);
  lista.innerHTML = ksiazki.length
    ? ksiazki.map(pozycjaPolki).join('')
    : '<li class="komunikat">Na razie pusto. <a href="index.html">Wybierz coś z listy książek.</a></li>';
}

// Pobiera półki i pokazuje obie listy
async function pokazPolki() {
  const komunikat = document.querySelector('#komunikat');
  try {
    const ksiazki = await pobierzPolki();
    wypelnijListe('#lista-przeczytane', ksiazki.filter(function (k) { return k.status === 'read'; }));
    wypelnijListe('#lista-chce', ksiazki.filter(function (k) { return k.status === 'want_to_read'; }));
    pokazKomunikat(komunikat, '');
  } catch (blad) {
    console.error(blad);
    pokazKomunikat(komunikat, 'Nie udało się wczytać półek. Spróbuj odświeżyć stronę.', 'blad');
  }
}

// Zdejmuje książkę z półki i odświeża listy
async function usunZPolki(slug) {
  const { error } = await baza.from('user_books').update({ status: null }).eq('book_id', slug);
  if (error) {
    console.error(error);
    pokazKomunikat(document.querySelector('#komunikat'), 'Nie udało się usunąć. Spróbuj ponownie.', 'blad');
    return;
  }
  await pokazPolki();
}


// ---------- Start ----------

async function startPanelu() {
  const uzytkownik = await pobierzUzytkownika(); // z auth.js

  // Panel jest tylko dla zalogowanych
  if (!uzytkownik) {
    window.location.href = 'logowanie.html';
    return;
  }

  const imie = uzytkownik.user_metadata.display_name || uzytkownik.email;
  document.querySelector('#powitanie').textContent = 'Witaj, ' + imie + '!';

  // Jedno nasłuchiwanie na cały panel – działa też dla przycisków dodanych później
  document.querySelector('.panel-listy').addEventListener('click', function (zdarzenie) {
    const przycisk = zdarzenie.target.closest('[data-usun]');
    if (przycisk) usunZPolki(przycisk.dataset.usun);
  });

  await pokazPolki();
}

startPanelu();
