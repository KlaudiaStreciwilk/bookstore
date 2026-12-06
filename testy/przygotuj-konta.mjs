// ==========================================================
// przygotuj-konta.mjs – zakłada konta testowe A i B w LOKALNYM Supabase.
// Używany w CI (.github/workflows/bezpieczenstwo.yml). Hasła przychodzą
// ze zmiennych środowiskowych (w CI są losowane przy każdym uruchomieniu),
// więc żadne hasło nie trafia do repozytorium (lekcja z audytu, A14).
// SERVICE_ROLE_KEY to klucz lokalnej instancji z `supabase status` –
// NIGDY nie używać tu klucza projektu produkcyjnego.
// ==========================================================
import { createClient } from '@supabase/supabase-js';

const { SUPABASE_URL, SERVICE_ROLE_KEY, A_EMAIL, A_HASLO, B_EMAIL, B_HASLO } = process.env;
if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !A_EMAIL || !A_HASLO || !B_EMAIL || !B_HASLO) {
  console.error('Brak zmiennych środowiskowych (SUPABASE_URL, SERVICE_ROLE_KEY, A_EMAIL, A_HASLO, B_EMAIL, B_HASLO).');
  process.exit(1);
}
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(SUPABASE_URL)) {
  console.error('Ten skrypt działa tylko na lokalnym Supabase.');
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

for (const [email, haslo, nazwa] of [[A_EMAIL, A_HASLO, 'Tester A'], [B_EMAIL, B_HASLO, 'Tester B']]) {
  const { error } = await admin.auth.admin.createUser({
    email, password: haslo, email_confirm: true, user_metadata: { display_name: nazwa },
  });
  if (error && error.code !== 'email_exists') throw error;
  console.log(`Konto ${email}: ${error ? 'już istnieje' : 'utworzone'}`);
}
