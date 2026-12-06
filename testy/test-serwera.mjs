// ==========================================================
// test-serwera.mjs – sprawdza konfigurację serwera WWW (nginx):
//   A2  nagłówki bezpieczeństwa, A9  pliki deweloperskie niedostępne,
//   A10 brak wersji serwera,     A11 limit żądań (odpowiedź 429).
// Uruchomienie (PowerShell, folder testy/, strona w Dockerze – patrz serwer/nginx.conf):
//   node test-serwera.mjs                      # domyślnie http://localhost:8080
//   $env:STRONA="http://localhost:8088"; node test-serwera.mjs
// Kod wyjścia 1, gdy którykolwiek test nie przejdzie (audyt A13).
// ==========================================================

const STRONA = (process.env.STRONA ?? 'http://localhost:8080').replace(/\/$/, '');
const wyniki = [];

function zapisz(opis, ok, szczegoly = '') {
  wyniki.push(ok);
  console.log(`${ok ? 'OK    ' : 'BŁĄD  '} | ${opis}${szczegoly ? '  (' + szczegoly + ')' : ''}`);
}

// ---------- A2 + A10: nagłówki strony głównej ----------
const odp = await fetch(`${STRONA}/index.html`);
const h = odp.headers;
zapisz('strona główna odpowiada 200', odp.status === 200, `status ${odp.status}`);

const csp = h.get('content-security-policy') ?? '';
zapisz('Content-Security-Policy ustawione', csp.includes("default-src 'self'") && csp.includes("script-src 'self'"));
zapisz('CSP blokuje osadzanie w ramce (frame-ancestors)', csp.includes("frame-ancestors 'none'"));
zapisz('X-Frame-Options: DENY', h.get('x-frame-options') === 'DENY', h.get('x-frame-options') ?? 'brak');
zapisz('X-Content-Type-Options: nosniff', h.get('x-content-type-options') === 'nosniff', h.get('x-content-type-options') ?? 'brak');
zapisz('Referrer-Policy ustawione', Boolean(h.get('referrer-policy')), h.get('referrer-policy') ?? 'brak');
zapisz('Permissions-Policy ustawione', Boolean(h.get('permissions-policy')), h.get('permissions-policy') ?? 'brak');
zapisz('nagłówek Server bez numeru wersji', !/\d/.test(h.get('server') ?? ''), `Server: ${h.get('server') ?? 'brak'}`);

// strona błędu 404 też nie może zdradzać wersji
const odp404 = await fetch(`${STRONA}/nie-ma-takiej-strony`);
const tresc404 = await odp404.text();
zapisz('strona 404 bez numeru wersji nginx', odp404.status === 404 && !/nginx\/\d/.test(tresc404));

// ---------- A9: pliki deweloperskie ----------
const ukryte = [
  '/supabase/config.toml',
  '/supabase/migrations/20261105120000_user_panel.sql',
  '/STRUKTURA.md',
  '/.claude/settings.json',
  '/.git/config',
  '/.gitignore',
  '/serwer/nginx.conf',
  '/testy/test-bezpieczenstwa.mjs',
];
for (const sciezka of ukryte) {
  const r = await fetch(STRONA + sciezka);
  zapisz(`niedostępny: ${sciezka}`, r.status === 404, `status ${r.status}`);
}

// ---------- A11: limit żądań ----------
// 200 żądań naraz z jednego adresu – część musi dostać 429.
const odpowiedzi = await Promise.all(
  Array.from({ length: 200 }, () => fetch(`${STRONA}/index.html`).then((r) => r.status).catch(() => 0)),
);
const ile429 = odpowiedzi.filter((s) => s === 429).length;
zapisz('limit żądań: część z 200 równoczesnych żądań dostaje 429', ile429 > 0, `429: ${ile429}, 200: ${odpowiedzi.filter((s) => s === 200).length}`);

const ok = wyniki.filter(Boolean).length;
console.log(`\nZaliczone: ${ok}/${wyniki.length}`);
if (ok < wyniki.length) process.exitCode = 1;
