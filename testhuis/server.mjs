// Een nagemaakte Supabase voor het testhuishouden: een echte Postgres (PGlite) in het geheugen, gevuld met
// supabase/schema.sql, achter dezelfde adressen als Supabase. Zo zijn inloggen, opslaan en de afscherming per
// huishouden te testen zonder ooit bij de echte gegevens te komen. Alles is weg zodra dit stopt.
// Ondersteunt alleen wat Stekkie gebruikt; een onbekend verzoek geeft een duidelijke fout.
import { createServer } from "node:http";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

export const TEST_USERS = {
  test: { id: "00000000-0000-4000-8000-000000000001", email: "test@stekkie.test", password: "testhuis" },
  buren: { id: "00000000-0000-4000-8000-000000000002", email: "buren@stekkie.test", password: "testhuis" },
};

const BASE_SQL = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, email text unique, created_at timestamptz default now(), last_sign_in_at timestamptz, raw_user_meta_data jsonb default '{}');
create table auth.mfa_factors (id uuid primary key, user_id uuid, status text);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt() ->> 'role' $$;
create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant usage on schema public, auth, storage to anon, authenticated, service_role;
grant execute on all functions in schema auth, storage to anon, authenticated, service_role;
grant select on auth.users, auth.mfa_factors to service_role;
grant all on storage.objects, storage.buckets to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`;

const lit = (v) => `'${String(v).replaceAll("'", "''")}'`;
const ident = (name) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) throw Object.assign(new Error(`Testhuis kent deze kolom of tabel niet: ${name}`), { code: "TESTHUIS" });
  return `"${name}"`;
};

/** Splitst "a,b,"c,d"" op komma's buiten aanhalingstekens. */
const splitList = (text) => [...text.matchAll(/"((?:[^"\\]|\\.)*)"|([^,]+)/g)].map((m) => m[1]?.replace(/\\(.)/g, "$1") ?? m[2]);

const OPS = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=", like: "like", ilike: "ilike" };

function condition(column, expression) {
  const col = ident(column);
  if (expression.startsWith("not.")) return `not (${condition(column, expression.slice(4))})`;
  const dot = expression.indexOf(".");
  const op = expression.slice(0, dot);
  const value = expression.slice(dot + 1);
  if (op === "is") return `${col} is ${{ null: "null", true: "true", false: "false" }[value]}`;
  if (op === "in") {
    const list = splitList(value.slice(1, -1));
    return list.length ? `${col} in (${list.map(lit).join(",")})` : "false";
  }
  if (op === "cs") return `${col} @> ${lit(value)}`;
  if (!OPS[op]) throw new Error(`Testhuis kent dit filter niet: ${op}`);
  return `${col} ${OPS[op]} ${lit(op.endsWith("like") ? value.replaceAll("*", "%") : value)}`;
}

const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);

export async function startTesthuis({ port = 0 } = {}) {
  const db = await PGlite.create();
  await db.exec(BASE_SQL);
  await db.exec(readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8"));
  await db.exec("alter table auth.users disable trigger block_signups_when_closed");
  for (const u of Object.values(TEST_USERS)) await db.query("insert into auth.users (id, email) values ($1, $2)", [u.id, u.email]);
  await db.exec(`insert into house_settings (user_id, is_admin) values (${lit(TEST_USERS.test.id)}, true) on conflict (user_id) do update set is_admin = true`);

  const secret = randomBytes(32);
  const b64 = (v) => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");
  const sign = (claims) => {
    const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(claims)}`;
    return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
  };
  const verify = (token) => {
    const [head, body, signature] = String(token ?? "").split(".");
    if (!signature || createHmac("sha256", secret).update(`${head}.${body}`).digest("base64url") !== signature) return null;
    return JSON.parse(Buffer.from(body, "base64url").toString());
  };
  const anonKey = sign({ role: "anon" });
  const serviceKey = sign({ role: "service_role" });
  const files = new Map();

  const userJson = (id) => {
    const u = Object.values(TEST_USERS).find((x) => x.id === id);
    return u && { id: u.id, aud: "authenticated", role: "authenticated", email: u.email, app_metadata: {}, user_metadata: {}, factors: [], created_at: "2026-01-01T00:00:00Z" };
  };
  const session = (id) => {
    const expires = Math.floor(Date.now() / 1000) + 8 * 3600;
    const access_token = sign({ sub: id, role: "authenticated", aal: "aal1", session_id: randomUUID(), exp: expires, amr: [{ method: "password", timestamp: expires }] });
    return { access_token, token_type: "bearer", expires_in: 8 * 3600, expires_at: expires, refresh_token: `verversen-${id}`, user: userJson(id) };
  };

  /** Voert één opdracht uit als de gebruiker van dit verzoek, dus met alle afscherming van de database. */
  const asUser = (claims, sql) =>
    db.transaction(async (tx) => {
      await tx.exec(`set local role ${ident(claims.role ?? "anon")}; select set_config('request.jwt.claims', ${lit(JSON.stringify(claims))}, true);`);
      return (await tx.query(sql)).rows;
    });

  async function rest(req, url, claims, body) {
    const prefer = req.headers.prefer ?? "";
    const name = url.pathname.slice("/rest/v1/".length);
    if (name.startsWith("rpc/")) {
      const args = Object.entries(body ?? {}).map(([k, v]) => `${ident(k)} => ${v !== null && typeof v === "object" ? `${lit(JSON.stringify(v))}::jsonb` : v === null ? "null" : lit(v)}`);
      const [row] = await asUser(claims, `select to_json(r) as v from public.${ident(name.slice(4))}(${args.join(", ")}) as r`);
      return { status: 200, json: row?.v ?? null };
    }
    const table = `public.${ident(name)}`;
    const where = [...url.searchParams].filter(([k]) => !RESERVED.has(k)).map(([k, v]) => condition(k, v));
    const whereSql = where.length ? ` where ${where.join(" and ")}` : "";
    const select = url.searchParams.get("select") ?? "*";
    const columns = select === "*" ? "*" : select.split(",").map(ident).join(", ");
    const single = (req.headers.accept ?? "").includes("vnd.pgrst.object");
    const finish = (rows, status, headers) => {
      if (!single) return { status, json: rows, headers };
      if (rows.length === 1) return { status, json: rows[0], headers };
      return { status: 406, json: { code: "PGRST116", message: "Cannot coerce the result to a single JSON object", details: `The result contains ${rows.length} rows`, hint: null } };
    };

    if (req.method === "GET" || req.method === "HEAD") {
      const order = (url.searchParams.get("order") ?? "").split(",").filter(Boolean).map((part) => {
        const [col, ...rest] = part.split(".");
        return `${ident(col)} ${rest.includes("desc") ? "desc" : "asc"}${rest.includes("nullsfirst") ? " nulls first" : rest.includes("nullslast") ? " nulls last" : ""}`;
      });
      const limit = url.searchParams.get("limit");
      const offset = url.searchParams.get("offset");
      const headers = {};
      if (prefer.includes("count=")) {
        const [{ n }] = await asUser(claims, `select count(*)::int as n from ${table}${whereSql}`);
        headers["content-range"] = `*/${n}`;
      }
      if (req.method === "HEAD") return { status: 200, headers };
      const [{ v }] = await asUser(
        claims,
        `select coalesce(json_agg(q), '[]') as v from (select ${columns} from ${table}${whereSql}${order.length ? ` order by ${order.join(", ")}` : ""}${limit ? ` limit ${Number(limit)}` : ""}${offset ? ` offset ${Number(offset)}` : ""}) q`,
      );
      return finish(v, 200, headers);
    }

    let sql;
    if (req.method === "POST") {
      const rows = Array.isArray(body) ? body : [body];
      const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))].map(ident);
      const source = `from jsonb_populate_recordset(null::${table}, ${lit(JSON.stringify(rows))}::jsonb)`;
      sql = keys.length ? `insert into ${table} (${keys.join(", ")}) select ${keys.join(", ")} ${source}` : `insert into ${table} default values`;
      if (prefer.includes("resolution=")) {
        let target = url.searchParams.get("on_conflict")?.split(",").map(ident);
        if (!target) {
          const pk = await db.query("select a.attname from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = $1::regclass and i.indisprimary", [table]);
          target = pk.rows.map((r) => ident(r.attname));
        }
        sql += ` on conflict (${target.join(", ")}) do ${prefer.includes("ignore") ? "nothing" : `update set ${keys.map((k) => `${k} = excluded.${k}`).join(", ")}`}`;
      }
    } else if (req.method === "PATCH") {
      const keys = Object.keys(body).map(ident);
      if (keys.length === 0) return { status: 204 };
      // Zoals PostgREST: bestaat de kolom niet, dan is dat een duidelijke fout.
      sql = `update ${table} set ${keys.map((k) => `${k} = (jsonb_populate_record(null::${table}, ${lit(JSON.stringify(body))}::jsonb)).${k}`).join(", ")}${whereSql}`;
    } else if (req.method === "DELETE") {
      if (!whereSql) return { status: 400, json: { code: "21000", message: "DELETE requires a WHERE clause" } };
      sql = `delete from ${table}${whereSql}`;
    } else throw new Error(`Testhuis kent deze methode niet: ${req.method}`);

    if (!prefer.includes("return=representation")) {
      await asUser(claims, sql);
      return { status: req.method === "POST" ? 201 : 204 };
    }
    const [{ v }] = await asUser(claims, `with q as (${sql} returning ${columns}) select coalesce(json_agg(q), '[]') as v from q`);
    return finish(v, req.method === "POST" ? 201 : 200);
  }

  function auth(req, url, claims, body) {
    const path = url.pathname.slice("/auth/v1/".length);
    if (path === "token") {
      const user = url.searchParams.get("grant_type") === "password"
        ? Object.values(TEST_USERS).find((u) => u.email === body.email && u.password === body.password)
        : Object.values(TEST_USERS).find((u) => body.refresh_token === `verversen-${u.id}`);
      return user ? { status: 200, json: session(user.id) } : { status: 400, json: { error_code: "invalid_credentials", msg: "Invalid login credentials" } };
    }
    if (path === "user" && req.method === "GET") {
      const user = claims.sub && userJson(claims.sub);
      return user ? { status: 200, json: user } : { status: 403, json: { error_code: "bad_jwt", msg: "invalid JWT" } };
    }
    if (path === "logout") return { status: 204 };
    if (path === "admin/users" && claims.role === "service_role") return { status: 200, json: { users: Object.values(TEST_USERS).map((u) => userJson(u.id)), aud: "authenticated" } };
    return { status: 404, json: { msg: `Testhuis kent dit niet: ${req.method} ${url.pathname}` } };
  }

  function storage(req, url, claims, raw, base) {
    const path = decodeURIComponent(url.pathname.slice("/storage/v1/".length));
    const json = () => JSON.parse(raw.toString() || "{}");
    if (path.startsWith("bucket")) return { status: 200, json: { id: path.split("/")[1] ?? json().id, name: path.split("/")[1] ?? json().id } };
    if (path.startsWith("object/list/")) {
      const bucket = path.slice("object/list/".length);
      return { status: 200, json: [...files].filter(([k]) => k.startsWith(`${bucket}/`)).reverse().map(([k, f]) => ({ name: k.slice(bucket.length + 1), created_at: f.at, metadata: { size: f.data.length } })) };
    }
    if (path.startsWith("object/sign/")) {
      if (path.split("/").length === 3) return { status: 200, json: json().paths.map((p) => ({ path: p, signedURL: `/object/${path.split("/")[2]}/${p}`, error: null })) };
      return { status: 200, json: { signedURL: `/${path.replace("object/sign/", "object/")}` } };
    }
    const key = path.replace(/^object\/(authenticated\/|public\/)?/, "");
    if (req.method === "POST" || req.method === "PUT") {
      // Het bestand zit in een formulier; voor de test volstaat de inhoud tussen de eerste lege regel en de afsluiter.
      const type = req.headers["content-type"] ?? "";
      let data = raw;
      const boundary = type.match(/boundary=(.+)$/)?.[1];
      if (boundary) {
        const part = raw.toString("latin1").split(`--${boundary}`).find((p) => /name=""|filename=/.test(p)) ?? "";
        data = Buffer.from(part.slice(part.indexOf("\r\n\r\n") + 4, -2), "latin1");
      }
      files.set(key, { data, at: new Date().toISOString() });
      return { status: 200, json: { Key: key, Id: randomUUID() } };
    }
    if (req.method === "DELETE") {
      for (const p of json().prefixes ?? []) files.delete(`${key}/${p}`);
      return { status: 200, json: [] };
    }
    const file = files.get(key);
    return file ? { status: 200, raw: file.data } : { status: 404, json: { message: "Object not found", base } };
  }

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks);
    const claims = verify((req.headers.authorization ?? "").replace(/^Bearer /, "")) ?? { role: "anon" };
    const cors = { "access-control-allow-origin": req.headers.origin ?? "*", "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*", "access-control-allow-methods": "*" };
    let out;
    try {
      const body = () => (raw.length ? JSON.parse(raw.toString()) : null);
      if (req.method === "OPTIONS") out = { status: 204 };
      else if (url.pathname.startsWith("/rest/v1/")) out = await rest(req, url, claims, body());
      else if (url.pathname.startsWith("/auth/v1/")) out = auth(req, url, claims, body());
      else if (url.pathname.startsWith("/storage/v1/")) out = storage(req, url, claims, raw);
      else out = { status: 404, json: { message: "onbekend adres" } };
    } catch (err) {
      out = { status: err.code === "42501" ? 403 : err.code === "23505" ? 409 : 400, json: { code: err.code ?? "TESTHUIS", message: err.message, details: err.detail ?? null, hint: err.hint ?? null } };
    }
    res.writeHead(out.status, { ...cors, ...(out.json !== undefined ? { "content-type": "application/json" } : {}), ...out.headers });
    res.end(out.raw ?? (out.json !== undefined && req.method !== "HEAD" ? JSON.stringify(out.json) : undefined));
  });
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  const address = `http://127.0.0.1:${server.address().port}`;

  return {
    db,
    env: { NEXT_PUBLIC_SUPABASE_URL: address, NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey, SUPABASE_SERVICE_ROLE_KEY: serviceKey },
    stop: async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      await db.close();
    },
  };
}
