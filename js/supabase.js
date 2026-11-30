// ==========================================================
// supabase.js – połączenie z bazą Supabase
//
// Biblioteka supabase-js jest wczytywana z CDN w pliku HTML
// i daje nam globalny obiekt "supabase".
//
// Klucz poniżej to PUBLICZNY klucz "anon" – może być widoczny
// w przeglądarce. Dane chroni RLS (Row Level Security) w bazie:
// każdy użytkownik widzi i zmienia tylko swoje półki.
// NIGDY nie wpisuj tu klucza "service_role"!
// ==========================================================

const SUPABASE_URL = 'https://dfpfeobhychuzbziqgsw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmcGZlb2JoeWNodXpiemlxZ3N3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MDYwMDksImV4cCI6MjExMTI4MjAwOX0.j78rgZEt_ToWpcs8TQazTP72KKlvhUjzyVCpns6aDdc';

// "baza" – tego obiektu używamy we wszystkich innych plikach
const baza = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
