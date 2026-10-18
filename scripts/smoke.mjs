// Snelle controle van een draaiende Stekkie: alleen wat een buitenstaander (zonder inlog) kan zien.
// Gebruik: npm run smoke            (controleert https://onsstekkie.vercel.app)
//          npm run smoke -- http://localhost:3000
const base = (process.argv[2] ?? process.env.SMOKE_URL ?? "https://onsstekkie.vercel.app").replace(/\/$/, "");
const isHttps = base.startsWith("https://");

let failed = 0;
const results = [];

async function check(name, fn) {
  try {
    const problem = await fn();
    if (problem) throw new Error(problem);
    results.push(`  ok    ${name}`);
  } catch (err) {
    failed++;
    results.push(`  FOUT  ${name}: ${err.message}`);
  }
}

const get = (path, init) => fetch(base + path, { redirect: "manual", ...init });

await check("landingspagina laadt", async () => {
  const r = await get("/");
  const html = await r.text();
  if (r.status !== 200) return `status ${r.status}`;
  if (!html.includes("<title>")) return "geen titel";
  if (!/og:title/.test(html)) return "geen voorbeeld voor delen (og:title)";
});

await check("inlogpagina laadt", async () => {
  const r = await get("/login");
  if (r.status !== 200) return `status ${r.status}`;
});

for (const path of ["/dashboard", "/dashboard/bank", "/dashboard/beheer/tweestaps", "/kind", "/noodmap", "/afdrukken", "/login/verificatie"]) {
  await check(`${path} stuurt een buitenstaander naar inloggen`, async () => {
    const r = await get(path);
    if (r.status !== 307 && r.status !== 308 && r.status !== 302) return `status ${r.status} in plaats van een doorverwijzing`;
    if (!(r.headers.get("location") ?? "").includes("/login")) return `verwijst naar ${r.headers.get("location")}`;
  });
}

for (const path of ["/api/cron/backup", "/api/cron/push-reminders"]) {
  await check(`${path} weigert zonder geheim`, async () => {
    const r = await get(path);
    if (r.status !== 401) return `status ${r.status}`;
  });
}

await check("onbekende agenda-link geeft 404", async () => {
  const r = await get("/api/agenda/abcdefghijklmnopqrstuvwxyz0123");
  if (r.status !== 404) return `status ${r.status}`;
});

for (const path of ["/.env", "/.env.local", "/.git/config", "/package.json", "/supabase/schema.sql"]) {
  await check(`${path} is niet bereikbaar`, async () => {
    const r = await get(path);
    if (r.status === 200) return "bereikbaar!";
  });
}

await check("beveiligingsheaders staan aan", async () => {
  const r = await get("/login");
  const h = (name) => r.headers.get(name) ?? "";
  if (!h("x-frame-options")) return "X-Frame-Options ontbreekt";
  if (h("x-content-type-options") !== "nosniff") return "X-Content-Type-Options ontbreekt";
  if (!h("referrer-policy")) return "Referrer-Policy ontbreekt";
  if (isHttps && !h("content-security-policy").includes("default-src 'self'")) return "Content-Security-Policy ontbreekt";
  if (isHttps && !h("strict-transport-security")) return "Strict-Transport-Security ontbreekt";
});

await check("de app is voor zoekmachines uitgesloten", async () => {
  const robots = await (await get("/robots.txt")).text();
  if (!/Disallow:\s*\/dashboard/.test(robots)) return "robots.txt sluit /dashboard niet uit";
  const login = await get("/login");
  if (!(login.headers.get("x-robots-tag") ?? "").includes("noindex")) return "geen noindex op /login";
});

await check("afbeelding voor delen bestaat", async () => {
  const r = await get("/opengraph-image");
  if (r.status !== 200) return `status ${r.status}`;
  if (!(r.headers.get("content-type") ?? "").includes("image/")) return "geen afbeelding";
});

await check("versie-adres antwoordt", async () => {
  const r = await get("/api/version");
  const body = await r.json();
  if (!body.id) return "geen versie";
});

console.log(`Controle van ${base}\n${results.join("\n")}\n`);
console.log(failed === 0 ? "Alles in orde." : `${failed} controle(s) mislukt.`);
process.exit(failed === 0 ? 0 : 1);
