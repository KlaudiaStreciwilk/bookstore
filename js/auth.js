// ==========================================================
// auth.js – logowanie, rejestracja, wylogowanie
// Wczytywany na każdej stronie, bo przyciski w nagłówku
// zależą od tego, czy ktoś jest zalogowany.
// ==========================================================


// Zwraca zalogowanego użytkownika albo null.
// Supabase pamięta sesję w localStorage przeglądarki.
async function pobierzUzytkownika() {
  const { data } = await baza.auth.getSession();
  return data.session ? data.session.user : null;
}

// Pokazuje w nagłówku przyciski dla gościa albo dla zalogowanego
function pokazMenu(zalogowany) {
  document.querySelectorAll('.tylko-gosc').forEach(function (el) {
    el.classList.toggle('ukryty', zalogowany);
  });
  document.querySelectorAll('.tylko-zalogowany').forEach(function (el) {
    el.classList.toggle('ukryty', !zalogowany);
  });
}

// Wylogowuje i wraca na stronę główną
async function wyloguj() {
  await baza.auth.signOut();
  window.location.href = 'index.html';
}

// Zamienia błąd z Supabase na zrozumiały komunikat po polsku
function opisBledu(blad) {
  if (blad.code === 'invalid_credentials') return 'Nieprawidłowy e-mail lub hasło.';
  if (blad.code === 'email_not_confirmed') return 'Najpierw potwierdź adres e-mail: kliknij link w wiadomości od nas.';
  if (blad.code === 'user_already_exists') return 'To konto już istnieje. Zaloguj się.';
  if (blad.code === 'weak_password') return 'To hasło jest zbyt słabe. Wybierz trudniejsze.';
  if (blad.status === 429) return 'Zbyt wiele prób. Spróbuj ponownie za kilka minut.';
  return 'Coś poszło nie tak. Spróbuj ponownie za chwilę.';
}


// ---------- Formularz logowania ----------

async function zaloguj(zdarzenie) {
  zdarzenie.preventDefault(); // nie przeładowuj strony
  const formularz = zdarzenie.target;
  const komunikat = formularz.querySelector('.komunikat');
  const przycisk = formularz.querySelector('button[type="submit"]');

  przycisk.disabled = true;
  pokazKomunikat(komunikat, 'Loguję…');

  const { error } = await baza.auth.signInWithPassword({
    email: formularz.email.value.trim(),
    password: formularz.haslo.value,
  });

  przycisk.disabled = false;

  if (error) {
    pokazKomunikat(komunikat, opisBledu(error), 'blad');
    return;
  }
  window.location.href = 'panel.html';
}


// ---------- Formularz rejestracji ----------

async function zarejestruj(zdarzenie) {
  zdarzenie.preventDefault();
  const formularz = zdarzenie.target;
  const komunikat = formularz.querySelector('.komunikat');
  const przycisk = formularz.querySelector('button[type="submit"]');

  // Resztę (długość, litery i cyfry) sprawdza już sam HTML
  if (formularz.haslo.value !== formularz.powtorz.value) {
    pokazKomunikat(komunikat, 'Hasła nie są takie same.', 'blad');
    return;
  }

  przycisk.disabled = true;
  pokazKomunikat(komunikat, 'Zakładam konto…');

  const { data, error } = await baza.auth.signUp({
    email: formularz.email.value.trim(),
    password: formularz.haslo.value,
    options: {
      // Nazwa trafia do tabeli profiles (robi to trigger w bazie)
      data: { display_name: formularz.nazwa.value.trim() },
      // Link z maila potwierdzającego wróci na tę stronę
      emailRedirectTo: new URL('logowanie.html', window.location.href).href,
    },
  });

  przycisk.disabled = false;

  if (error) {
    pokazKomunikat(komunikat, opisBledu(error), 'blad');
    return;
  }

  // Bez sesji = Supabase wysłał mail z linkiem potwierdzającym
  if (!data.session) {
    formularz.reset();
    pokazKomunikat(komunikat, 'Prawie gotowe! Sprawdź skrzynkę i kliknij link potwierdzający.', 'ok');
    return;
  }
  window.location.href = 'panel.html';
}


// ---------- Start ----------

async function startAuth() {
  const uzytkownik = await pobierzUzytkownika();
  pokazMenu(Boolean(uzytkownik));
  document.querySelector('#przycisk-wyloguj').addEventListener('click', wyloguj);

  const formularzLogowania = document.querySelector('#formularz-logowania');
  if (!formularzLogowania) return; // to nie jest strona logowania

  // Ktoś już zalogowany (np. właśnie kliknął link z maila) → do panelu
  if (uzytkownik) {
    window.location.href = 'panel.html';
    return;
  }

  // Link z maila wygasł albo był zły – Supabase dopisuje wtedy błąd do adresu
  if (window.location.hash.includes('error')) {
    pokazKomunikat(formularzLogowania.querySelector('.komunikat'),
      'Link potwierdzający wygasł lub jest nieprawidłowy. Spróbuj się zalogować albo zarejestruj się ponownie.', 'blad');
  }

  formularzLogowania.addEventListener('submit', zaloguj);
  document.querySelector('#formularz-rejestracji').addEventListener('submit', zarejestruj);
}

startAuth();
