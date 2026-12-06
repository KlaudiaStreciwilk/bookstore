// ==========================================================
// supabase.js – połączenie z bazą Supabase
//
// Biblioteka supabase-js jest wczytywana z naszego serwera
// (js/vendor/, przypięta wersja + atrybut integrity) i daje
// nam globalny obiekt "supabase".
//
// Klucze poniżej to PUBLICZNE klucze "anon"/"publishable" – mogą
// być widoczne w przeglądarce. Dane chroni RLS (Row Level Security)
// w bazie: każdy użytkownik widzi i zmienia tylko swoje półki.
// NIGDY nie wpisuj tu klucza "service_role" ani "secret"!
// ==========================================================

// Strona otwarta z localhost → lokalny Supabase (npx supabase start),
// w każdym innym przypadku → projekt w chmurze.
const LOKALNIE = ['localhost', '127.0.0.1'].includes(window.location.hostname);

const SUPABASE_URL = LOKALNIE
  ? 'http://127.0.0.1:54321'
  : 'https://dfpfeobhychuzbziqgsw.supabase.co';
const SUPABASE_ANON_KEY = LOKALNIE
  ? 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH'
  : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmcGZlb2JoeWNodXpiemlxZ3N3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MDYwMDksImV4cCI6MjExMTI4MjAwOX0.j78rgZEt_ToWpcs8TQazTP72KKlvhUjzyVCpns6aDdc';

// "baza" – tego obiektu używamy we wszystkich innych plikach.
// Sesja (token) trafia do sessionStorage zamiast localStorage (audyt A3):
// znika po zamknięciu karty, więc skradziony token żyje krócej,
// a na wspólnym komputerze nikt nie zostaje zalogowany „na zawsze”.
const baza = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { storage: window.sessionStorage, persistSession: true },
});
