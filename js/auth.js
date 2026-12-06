// ==========================================================
// auth.js – logowanie, rejestracja, potwierdzenie kodem, wylogowanie
// Wczytywany na każdej stronie, bo przyciski w nagłówku
// zależą od tego, czy ktoś jest zalogowany.
// ==========================================================


// Zwraca zalogowanego użytkownika albo null.
// Supabase pamięta sesję w sessionStorage karty (patrz supabase.js).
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
  if (blad.code === 'weak_password') return 'To hasło jest zbyt słabe. Wybierz trudniejsze.';
  if (blad.code === 'otp_expired') return 'Kod jest nieprawidłowy albo wygasł. Sprawdź najnowszy mail.';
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
    console.error('Supabase:', error.code, error.message); // szczegóły w konsoli (F12)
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

  // Zajęty e-mail traktujemy tak samo jak nowy (audyt A7): strona nie może
  // zdradzać, czy ktoś ma u nas konto. Przy włączonym potwierdzaniu e-maili
  // Supabase sam nie zwraca tu błędu – to zabezpieczenie na wypadek zmiany ustawień.
  const zajetyEmail = error && error.code === 'user_already_exists';

  if (error && !zajetyEmail) {
    console.error('Supabase:', error.code, error.message); // szczegóły w konsoli (F12)
    pokazKomunikat(komunikat, opisBledu(error), 'blad');
    return;
  }

  // Bez sesji = Supabase wysłał mail z kodem (i linkiem) potwierdzającym.
  // Ten sam ekran („Wysłaliśmy Ci maila z kodem”) widzi osoba z zajętym adresem.
  if (zajetyEmail || !data.session) {
    const email = formularz.email.value.trim();
    formularz.reset();
    pokazFormularzKodu(email);
    return;
  }
  window.location.href = 'panel.html';
}


// ---------- Potwierdzenie kodem z maila ----------
// Dzięki kodowi nie ma znaczenia, w której przeglądarce otworzy się mail:
// kod wpisujesz tutaj i logujesz się w TEJ przeglądarce.

// Chowa rejestrację, pokazuje formularz kodu (z wpisanym e-mailem)
function pokazFormularzKodu(email) {
  document.querySelector('#formularz-rejestracji').classList.add('ukryty');
  document.querySelector('#formularz-kodu').classList.remove('ukryty');
  if (email) document.querySelector('#kod-email').value = email;
  document.querySelector(email ? '#kod' : '#kod-email').focus();
}

// Odwrotnie: wraca do formularza rejestracji
function pokazRejestracje() {
  document.querySelector('#formularz-kodu').classList.add('ukryty');
  document.querySelector('#formularz-rejestracji').classList.remove('ukryty');
}

// Sprawdza kod w Supabase; gdy jest dobry – mamy sesję i idziemy do panelu
async function potwierdzKodem(zdarzenie) {
  zdarzenie.preventDefault();
  const formularz = zdarzenie.target;
  const komunikat = formularz.querySelector('[role="status"]');
  const przycisk = formularz.querySelector('button[type="submit"]');

  przycisk.disabled = true;
  pokazKomunikat(komunikat, 'Sprawdzam kod…');

  const { error } = await baza.auth.verifyOtp({
    email: formularz.email.value.trim(),
    token: formularz.kod.value.trim(),
    type: 'email',
  });

  przycisk.disabled = false;

  if (error) {
    console.error('Supabase:', error.code, error.message); // szczegóły w konsoli (F12)
    pokazKomunikat(komunikat, opisBledu(error), 'blad');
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
  document.querySelector('#formularz-kodu').addEventListener('submit', potwierdzKodem);
  document.querySelector('#pokaz-kod').addEventListener('click', function () { pokazFormularzKodu(''); });
  document.querySelector('#pokaz-rejestracje').addEventListener('click', pokazRejestracje);
}

startAuth();
