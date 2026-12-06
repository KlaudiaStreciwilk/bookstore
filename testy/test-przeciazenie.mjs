// ==========================================================
// test-przeciazenie.mjs – test odporności serwera WWW na nagły wzrost ruchu (A11)
// Przez kilka sekund wysyła dużo równoczesnych żądań z jednego adresu i liczy odpowiedzi.
// Serwer z dyrektywą limit_req ma oddawać nadmiar jako 429 (Too Many Requests),
// nie przestając przy tym odpowiadać – brak błędów połączenia oznacza, że nie „padł”.
// Uruchamiać TYLKO na własnym, lokalnym serwerze (patrz serwer/nginx.conf):
//   $env:STRONA="http://localhost:8088"; node test-przeciazenie.mjs
//   $env:SEKUNDY="5"; $env:ROWNOLEGLE="50"; node test-przeciazenie.mjs
// Kod wyjścia 1, gdy limit nie zadziałał lub serwer przestał odpowiadać (audyt A13).
// ==========================================================

const STRONA = (process.env.STRONA ?? 'http://localhost:8080').replace(/\/$/, '');
const SEKUNDY = Number(process.env.SEKUNDY ?? 5);
const ROWNOLEGLE = Number(process.env.ROWNOLEGLE ?? 50);

const licznik = { ok: 0, odmowa: 0, inne: 0, blad: 0 };
const koniec = Date.now() + SEKUNDY * 1000;

async function robotnik() {
  while (Date.now() < koniec) {
    try {
      const r = await fetch(`${STRONA}/index.html`);
      if (r.status === 200) licznik.ok++;
      else if (r.status === 429) licznik.odmowa++;
      else licznik.inne++;
    } catch {
      licznik.blad++;
    }
  }
}

console.log(`Cel: ${STRONA}  |  czas: ${SEKUNDY}s  |  równoległość: ${ROWNOLEGLE}`);
await Promise.all(Array.from({ length: ROWNOLEGLE }, robotnik));

const suma = licznik.ok + licznik.odmowa + licznik.inne + licznik.blad;
console.log(`Żądań łącznie:        ${suma}  (~${Math.round(suma / SEKUNDY)}/s)`);
console.log(`  200 OK:             ${licznik.ok}`);
console.log(`  429 Too Many Req.:  ${licznik.odmowa}`);
console.log(`  inne statusy:       ${licznik.inne}`);
console.log(`  błędy połączenia:   ${licznik.blad}`);

// Test zdany, gdy pojawiły się odpowiedzi 429 (limit działa)
// ORAZ nie było błędów połączenia (serwer przez cały czas odpowiadał).
const zdany = licznik.odmowa > 0 && licznik.blad === 0;
console.log(
  `\n${zdany ? 'OK  ' : 'BŁĄD'} | limit żądań ${licznik.odmowa > 0 ? 'działa' : 'NIE zadziałał'}, ` +
    `serwer ${licznik.blad === 0 ? 'cały czas odpowiadał' : 'przestał odpowiadać'}.`,
);
if (!zdany) process.exitCode = 1;
