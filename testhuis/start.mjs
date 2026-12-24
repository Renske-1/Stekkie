// npm run testhuis: Stekkie op je eigen computer met een verzonnen huishouden. Raakt de echte gegevens nooit.
import { spawn } from "node:child_process";
import { startTesthuis, TEST_USERS } from "./server.mjs";
import { vulVoorbeeld } from "./voorbeeld.mjs";

const PORT = 3219;
const huis = await startTesthuis({ port: 54399 });
await vulVoorbeeld(huis.db);

// Wat hier staat gaat vóór .env.local, dus de echte sleutels worden niet gebruikt.
const env = {
  ...process.env,
  ...huis.env,
  NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
  NOODMAP_KEY: Buffer.alloc(32, 1).toString("base64"),
  CRON_SECRET: "testhuis-cron",
  VAPID_PRIVATE_KEY: "",
  VAPID_PUBLIC_KEY: "",
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: "",
};
console.log(`Testhuis: http://localhost:${PORT}/login  (${TEST_USERS.test.email} of ${TEST_USERS.buren.email}, wachtwoord ${TEST_USERS.test.password})`);

const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-H", "localhost", "-p", String(PORT)], { env, stdio: "inherit" });
next.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => next.kill());
