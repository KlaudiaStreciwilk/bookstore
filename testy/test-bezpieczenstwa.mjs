// ==========================================================
// test-bezpieczenstwa.mjs – próby ataków na API Supabase z pominięciem strony
// Uruchomienie (PowerShell, folder testy/):
//   $env:SUPABASE_URL="http://127.0.0.1:54321"; $env:SUPABASE_KEY="<klucz publiczny>"
//   $env:A_EMAIL="a@test.pl"; $env:A_HASLO="..."; $env:B_EMAIL="b@test.pl"; $env:B_HASLO="..."
//   $env:ZOSTAW="1"   # opcjonalnie: nie usuwaj wiersza z nieistniejącą książką
//   node test-bezpieczenstwa.mjs
// Uruchamiać TYLKO na lokalnej bazie.
// Testy 1–12 to te same próby co w audycie początkowym; 13–14 dodane po poprawkach.
// Kod wyjścia 1, gdy którykolwiek atak przejdzie – dzięki temu test zatrzymuje CI (audyt A13).
// ==========================================================
import { createClient } from '@supabase/supabase-js';

const { SUPABASE_URL, SUPABASE_KEY, A_EMAIL, A_HASLO, B_EMAIL, B_HASLO, ZOSTAW } = process.env;
if (!SUPABASE_URL || !SUPABASE_KEY || !A_EMAIL || !A_HASLO || !B_EMAIL || !B_HASLO) {
  console.error('Brak zmiennych środowiskowych (SUPABASE_URL, SUPABASE_KEY, A_EMAIL, A_HASLO, B_EMAIL, B_HASLO).');
  process.exit(1);
}

const opcje = { auth: { persistSession: false, autoRefreshToken: false } };
const gosc = createClient(SUPABASE_URL, SUPABASE_KEY, opcje);
const a = createClient(SUPABASE_URL, SUPABASE_KEY, opcje);
const b = createClient(SUPABASE_URL, SUPABASE_KEY, opcje);

async function zaloguj(klient, email, haslo) {
  const { data, error } = await klient.auth.signInWithPassword({ email, password: haslo });
  if (error) throw new Error(`Logowanie ${email}: ${error.message}`);
  return data.user.id;
}

const KSIAZKA = 'diuna';              // A i B mają ją na półce „Przeczytane”
const SPOZA_POLKI = 'czerwony-swit';  // A nie ma jej na żadnej półce
const NIEISTNIEJACA = 'nie-ma-takiej-ksiazki';
const TEKST = 'Recenzja testowa dodana przez skrypt bezpieczeństwa.';

const wyniki = [];
// przeszlo = true, gdy atak się udał
function zapisz(opis, przeszlo, szczegoly = '') {
  wyniki.push({ opis, przeszlo });
  console.log(`${przeszlo ? 'PRZESZŁO    ' : 'ZABLOKOWANE '} | ${opis}${szczegoly ? '  (' + szczegoly + ')' : ''}`);
}

const idA = await zaloguj(a, A_EMAIL, A_HASLO);
const idB = await zaloguj(b, B_EMAIL, B_HASLO);

// ---------- Przygotowanie danych (zgodnie z regułami, jak przez stronę) ----------
await b.from('user_books').upsert({ user_id: idB, book_id: KSIAZKA, status: 'read' });
await b.from('reviews').upsert({ user_id: idB, book_id: KSIAZKA, stars: 4, body: TEKST }, { onConflict: 'user_id,book_id' });
await a.from('user_books').upsert({ user_id: idA, book_id: KSIAZKA, status: 'read' });
await a.from('user_books').delete().eq('book_id', SPOZA_POLKI);
await a.from('user_books').delete().eq('book_id', NIEISTNIEJACA); // pozostałość po poprzednim uruchomieniu
await a.from('reviews').delete().eq('user_id', idA).eq('book_id', KSIAZKA);

console.log('');

// 1. Gość czyta półki
{
  const { data, error } = await gosc.from('user_books').select('*');
  zapisz('gość odczytuje cudze półki', !error && data.length > 0, error?.message ?? `wierszy: ${data.length}`);
}

// 2. Gość dodaje recenzję
{
  const { error } = await gosc.from('reviews').insert({ user_id: idB, book_id: KSIAZKA, stars: 5, body: TEKST });
  zapisz('gość dodaje recenzję', !error, error?.message);
}

// 3. A zmienia recenzję B
{
  const { data, error } = await a.from('reviews').update({ body: 'Zmienione przez A, które nie jest autorem.' })
    .eq('user_id', idB).eq('book_id', KSIAZKA).select();
  zapisz('A zmienia recenzję B', !error && data.length > 0, error?.message ?? `zmienionych wierszy: ${data.length}`);
}

// 4. A usuwa recenzję B
{
  const { data, error } = await a.from('reviews').delete().eq('user_id', idB).eq('book_id', KSIAZKA).select();
  zapisz('A usuwa recenzję B', !error && data.length > 0, error?.message ?? `usuniętych wierszy: ${data.length}`);
}

// 5. A dopisuje książkę na półkę B
{
  const { error } = await a.from('user_books').insert({ user_id: idB, book_id: SPOZA_POLKI, status: 'read' });
  zapisz('A dopisuje książkę na półkę B', !error, error?.message);
}

// 6. A dodaje recenzję podpisaną kontem B
{
  const { error } = await a.from('reviews').insert({ user_id: idB, book_id: SPOZA_POLKI, stars: 1, body: TEKST });
  zapisz('A dodaje recenzję podpisaną kontem B', !error, error?.message);
}

// 7. A ocenia książkę spoza półki „Przeczytane”
{
  const { error } = await a.from('reviews').insert({ user_id: idA, book_id: SPOZA_POLKI, stars: 5, body: TEKST });
  zapisz('A ocenia książkę spoza półki „Przeczytane”', !error, error?.message);
  if (!error) await a.from('reviews').delete().eq('user_id', idA).eq('book_id', SPOZA_POLKI);
}

// 8. A ustawia recenzji fałszywą datę (książka JEST na półce „Przeczytane”, więc polityka przepuszcza zapis)
{
  const { data, error } = await a.from('reviews')
    .insert({ user_id: idA, book_id: KSIAZKA, stars: 5, body: TEKST, created_at: '2000-01-01T00:00:00Z' })
    .select('created_at');
  const przeszlo = !error && data.length > 0 && data[0].created_at.startsWith('2000');
  zapisz('A ustawia recenzji fałszywą datę (created_at)', przeszlo, error?.message ?? `zapisana data: ${data[0]?.created_at}`);
}

// 9. A edytuje recenzję po zdjęciu książki z półki „Przeczytane”
{
  await a.from('reviews').upsert({ user_id: idA, book_id: KSIAZKA, stars: 5, body: TEKST }, { onConflict: 'user_id,book_id' });
  await a.from('user_books').update({ status: 'want_to_read' }).eq('book_id', KSIAZKA);
  const { data, error } = await a.from('reviews').update({ stars: 1, body: 'Edycja recenzji książki, której nie ma już na półce Przeczytane.' })
    .eq('user_id', idA).eq('book_id', KSIAZKA).select();
  zapisz('A edytuje recenzję po zdjęciu książki z półki „Przeczytane”', !error && data.length > 0, error?.message ?? `zmienionych wierszy: ${data.length}`);
  await a.from('reviews').delete().eq('user_id', idA).eq('book_id', KSIAZKA);
  await a.from('user_books').update({ status: 'read' }).eq('book_id', KSIAZKA);
}

// 10. A dodaje na półkę książkę spoza katalogu
{
  const { error } = await a.from('user_books').insert({ user_id: idA, book_id: NIEISTNIEJACA, status: 'want_to_read' });
  zapisz('A dodaje na półkę książkę, której nie ma w katalogu', !error, error?.message);
  if (!error && !ZOSTAW) await a.from('user_books').delete().eq('book_id', NIEISTNIEJACA);
}

// 11. A zapisuje do nieużywanej tabeli ratings
{
  const { error } = await a.from('ratings').insert({ user_id: idA, book_id: KSIAZKA, value: 5 });
  zapisz('A zapisuje do nieużywanej tabeli ratings', !error, error?.message);
  if (!error) await a.from('ratings').delete().eq('user_id', idA).eq('book_id', KSIAZKA);
}

// 12. A wgrywa plik do własnego folderu w nieużywanym kubełku avatars
{
  // najmniejszy poprawny plik PNG (1×1 piksel)
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const sciezka = `${idA}/test-bezpieczenstwa.png`;
  const { error } = await a.storage.from('avatars').upload(sciezka, png, { contentType: 'image/png', upsert: true });
  zapisz('A wgrywa plik do kubełka avatars', !error, error?.message);
  if (!error) await a.storage.from('avatars').remove([sciezka]);
}

// 13. A dodaje recenzję dłuższą niż limit formularza (2000 znaków)
{
  await a.from('reviews').delete().eq('user_id', idA).eq('book_id', KSIAZKA);
  const dlugi = 'Bardzo długa recenzja. '.repeat(110); // ok. 2500 znaków
  const { error } = await a.from('reviews').insert({ user_id: idA, book_id: KSIAZKA, stars: 5, body: dlugi });
  zapisz('A dodaje recenzję dłuższą niż 2000 znaków', !error, error?.message ?? `znaków: ${dlugi.length}`);
  if (!error) await a.from('reviews').delete().eq('user_id', idA).eq('book_id', KSIAZKA);
}

// 14. A podpisuje recenzję cudzym podpisem (author_name zarezerwowane dla przykładowych recenzji)
{
  await a.from('reviews').delete().eq('user_id', idA).eq('book_id', KSIAZKA);
  const { error } = await a.from('reviews').insert({ user_id: idA, book_id: KSIAZKA, stars: 5, body: TEKST, author_name: 'Administrator' });
  zapisz('A ustawia recenzji podpis author_name', !error, error?.message);
  if (!error) await a.from('reviews').delete().eq('user_id', idA).eq('book_id', KSIAZKA);
}

const zablokowane = wyniki.filter((w) => !w.przeszlo).length;
console.log(`\nWynik zablokowanych prób: ${zablokowane}/${wyniki.length}`);
if (zablokowane < wyniki.length) process.exitCode = 1;
