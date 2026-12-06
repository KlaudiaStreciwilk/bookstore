// ==========================================================
// recenzje.js – recenzje na stronie książki:
//   • lista recenzji wszystkich czytelników + średnia gwiazdek
//   • formularz: gwiazdki (1–5) + kilka zdań o książce
//     (tylko dla zalogowanych, którzy mają książkę w „Przeczytanych”)
// Uruchamiane z ksiazki.js: pokazRecenzje(slug, uzytkownik, status)
// ==========================================================


// ---------- Pomocnicze ----------

// 4 → "★★★★☆"
function gwiazdki(liczba) {
  return '★'.repeat(liczba) + '☆'.repeat(5 - liczba);
}

// Data po polsku, np. "18 listopada 2026"
function dataPoPolsku(tekstDaty) {
  return new Date(tekstDaty).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
}

// Ile najnowszych recenzji pokazujemy pod książką
const LIMIT_RECENZJI = 50;

// Pobiera recenzje jednej książki (najnowsze pierwsze) razem z nazwą autora z profiles
async function pobierzRecenzje(slug) {
  const { data, error } = await baza
    .from('reviews')
    .select('user_id, author_name, stars, body, created_at, profiles(display_name)')
    .eq('book_id', slug)
    .order('created_at', { ascending: false })
    .limit(LIMIT_RECENZJI); // audyt A11: nigdy nie pobieramy „wszystkiego naraz”

  if (error) throw error;
  return data;
}


// ---------- Wyświetlanie ----------

// Średnia gwiazdek, np. "★ 4,5 · 2 recenzje"
function pokazSrednia(recenzje) {
  const zGwiazdkami = recenzje.filter(function (r) { return r.stars; });
  const miejsce = document.querySelector('#srednia');

  if (zGwiazdkami.length === 0) {
    miejsce.textContent = 'Nikt jeszcze nie ocenił tej książki.';
    return;
  }

  const suma = zGwiazdkami.reduce(function (razem, r) { return razem + r.stars; }, 0);
  const srednia = (suma / zGwiazdkami.length).toLocaleString('pl-PL', { maximumFractionDigits: 1 });
  const ile = recenzje.length;
  miejsce.textContent = `★ ${srednia} · ${ile} ${odmiana(ile, 'recenzja', 'recenzje', 'recenzji')}`;
}

// HTML jednej recenzji na liście
function recenzjaHtml(recenzja, mojeId) {
  // Prawdziwa recenzja ma nazwę z profilu; przykładowa – podpis z author_name
  const autor = recenzja.profiles ? recenzja.profiles.display_name : recenzja.author_name;
  const moja = mojeId && recenzja.user_id === mojeId;
  const ocena = recenzja.stars
    ? `<span class="gwiazdki" aria-label="Ocena ${recenzja.stars} na 5">${gwiazdki(recenzja.stars)}</span>`
    : '';

  return `
    <li class="recenzja${moja ? ' recenzja-moja' : ''}">
      <div class="recenzja-gora">
        <strong>${oczysc(autor)}${moja ? ' (Ty)' : ''}</strong>
        ${ocena}
      </div>
      <p class="recenzja-data">${dataPoPolsku(recenzja.created_at)}</p>
      <p class="recenzja-tekst">${oczysc(recenzja.body)}</p>
    </li>`;
}


// ---------- Formularz oceny ----------

// HTML formularza; "moja" = istniejąca recenzja tej osoby (wtedy pola są wypełnione)
function formularzRecenzjiHtml(moja) {
  const wybrane = moja ? moja.stars : 0;

  const radia = [1, 2, 3, 4, 5].map(function (n) {
    return `
      <label class="gwiazdka${n <= wybrane ? ' zapalona' : ''}">
        <input type="radio" name="gwiazdki" value="${n}" required ${n === wybrane ? 'checked' : ''}>
        <span aria-hidden="true">★</span>
        <span class="tylko-czytnik">${n} na 5</span>
      </label>`;
  }).join('');

  return `
    <form id="formularz-recenzji" class="formularz">
      <h3>${moja ? 'Twoja recenzja' : 'Oceń tę książkę'}</h3>

      <fieldset class="wybor-gwiazdek">
        <legend>Ile gwiazdek?</legend>
        <div class="gwiazdki-rzad">${radia}</div>
      </fieldset>

      <div class="pole">
        <label for="tekst-recenzji">Kilka zdań o książce (min. 20 znaków)</label>
        <textarea id="tekst-recenzji" name="tekst" rows="4" required minlength="20" maxlength="2000">${moja ? oczysc(moja.body) : ''}</textarea>
      </div>

      <div class="przyciski-polki">
        <button class="przycisk" type="submit">${moja ? 'Zapisz zmiany' : 'Dodaj recenzję'}</button>
        ${moja ? '<button class="przycisk przycisk-jasny" type="button" id="usun-recenzje">Usuń recenzję</button>' : ''}
      </div>
      <p class="komunikat" role="status"></p>
    </form>`;
}

// Zapala gwiazdki od 1 do wybranej (żeby było widać np. ★★★☆☆)
function podswietlGwiazdki(wybrana) {
  document.querySelectorAll('.gwiazdka').forEach(function (etykieta, indeks) {
    etykieta.classList.toggle('zapalona', indeks < wybrana);
  });
}

// Zamienia błąd z bazy na zrozumiały komunikat
function opisBleduRecenzji(blad) {
  if (blad.code === '42501') return 'Najpierw oznacz książkę jako „Przeczytana”.'; // RLS nie pozwolił
  if (blad.code === '23514') return 'Recenzja musi mieć co najmniej 20 znaków.';   // check w bazie
  return 'Nie udało się zapisać. Spróbuj ponownie.';
}

// Zapisuje (albo poprawia) recenzję i odświeża sekcję
async function zapiszRecenzje(zdarzenie, slug, uzytkownik, status) {
  zdarzenie.preventDefault();
  const formularz = zdarzenie.target;
  const komunikat = formularz.querySelector('.komunikat');

  const { error } = await baza.from('reviews').upsert({
    user_id: uzytkownik.id,
    book_id: slug,
    stars: Number(formularz.gwiazdki.value),
    body: formularz.tekst.value.trim(),
  }, { onConflict: 'user_id,book_id' });

  if (error) {
    console.error('Supabase:', error.code, error.message);
    pokazKomunikat(komunikat, opisBleduRecenzji(error), 'blad');
    return;
  }
  await pokazRecenzje(slug, uzytkownik, status);
  pokazKomunikat(document.querySelector('#formularz-recenzji .komunikat'), 'Zapisano. Dziękujemy za recenzję!', 'ok');
}

// Usuwa własną recenzję (po potwierdzeniu)
async function usunRecenzje(slug, uzytkownik, status) {
  if (!window.confirm('Na pewno usunąć Twoją recenzję?')) return;

  const { error } = await baza.from('reviews').delete().eq('user_id', uzytkownik.id).eq('book_id', slug);
  if (error) {
    console.error('Supabase:', error.code, error.message);
    pokazKomunikat(document.querySelector('#formularz-recenzji .komunikat'), 'Nie udało się usunąć. Spróbuj ponownie.', 'blad');
    return;
  }
  await pokazRecenzje(slug, uzytkownik, status);
}

// Wstawia formularz albo podpowiedź, co zrobić, żeby móc ocenić
function pokazMiejsceNaOcene(slug, uzytkownik, status, moja) {
  const miejsce = document.querySelector('#moja-recenzja');

  if (!uzytkownik) {
    miejsce.innerHTML = '<p class="podpowiedz"><a href="logowanie.html">Zaloguj się</a>, aby ocenić książkę.</p>';
    return;
  }
  if (status !== 'read') {
    miejsce.innerHTML = '<p class="podpowiedz">Oznacz książkę jako „Przeczytana” (przycisk wyżej), aby ją ocenić.</p>';
    return;
  }

  miejsce.innerHTML = formularzRecenzjiHtml(moja);
  const formularz = document.querySelector('#formularz-recenzji');

  formularz.addEventListener('change', function (zdarzenie) {
    if (zdarzenie.target.name === 'gwiazdki') podswietlGwiazdki(Number(zdarzenie.target.value));
  });
  formularz.addEventListener('submit', function (zdarzenie) {
    zapiszRecenzje(zdarzenie, slug, uzytkownik, status);
  });
  if (moja) {
    document.querySelector('#usun-recenzje').addEventListener('click', function () {
      usunRecenzje(slug, uzytkownik, status);
    });
  }
}


// ---------- Start (wołane z ksiazki.js) ----------

// status = półka zalogowanej osoby: 'read', 'want_to_read' albo null
async function pokazRecenzje(slug, uzytkownik, status) {
  const sekcja = document.querySelector('#recenzje');
  sekcja.classList.remove('ukryty');

  let recenzje;
  try {
    recenzje = await pobierzRecenzje(slug);
  } catch (blad) {
    console.error(blad);
    pokazKomunikat(document.querySelector('#srednia'), 'Nie udało się wczytać recenzji.', 'blad');
    return;
  }

  const mojeId = uzytkownik ? uzytkownik.id : null;
  const moja = recenzje.find(function (r) { return mojeId && r.user_id === mojeId; });

  pokazSrednia(recenzje);
  pokazMiejsceNaOcene(slug, uzytkownik, status, moja);
  document.querySelector('#lista-recenzji').innerHTML = recenzje.length
    ? recenzje.map(function (r) { return recenzjaHtml(r, mojeId); }).join('')
    : '<li class="podpowiedz">Bądź pierwszą osobą, która napisze recenzję!</li>';

  // Link "ksiazka.html?id=3#recenzje" (np. z panelu) – przewiń do recenzji, ale tylko raz
  if (window.location.hash === '#recenzje' && !sekcja.dataset.przewinieto) {
    sekcja.scrollIntoView();
    sekcja.dataset.przewinieto = 'tak';
  }
}
