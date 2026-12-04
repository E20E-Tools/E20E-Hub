// "Change database passwords" in the admin panel, on a Helm install: the agent.
// Runs in its own Deployment (<release>-db-password, dbPassword.panel) with a ServiceAccount
// that may read and change only this release's Secret and restart only its web Deployment.
// The app only records the request (selfhost_ops.jobs, kind 'db-password'). Every 15 seconds
// this:
//   - records that it is alive (selfhost_ops.state 'db_password_agent'): the panel offers the
//     button only then;
//   - takes a waiting request and sets new random passwords for the PostgreSQL superuser and
//     for eahub_app: first in the Secret (the old values kept next to them as *-previous, so an
//     interrupted change can be finished), then in the database (one transaction; if it fails
//     the Secret is put back), then restarts the web Deployment so the app signs in with them;
//   - records the result. The passwords are never logged, shown or stored anywhere else.
// Environment: DB_HOST, DB_PORT, DB_NAME, DB_SSLMODE, POSTGRES_USER, APP_DB_USER, NAMESPACE,
// RELEASE_OBJECT (the name of the release Secret), WEB_DEPLOYMENT; NODE_EXTRA_CA_CERTS = the ServiceAccount's ca.crt.
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import postgres from "postgres";

const SA = "/var/run/secrets/kubernetes.io/serviceaccount";
const API = `https://${process.env.KUBERNETES_SERVICE_HOST || "kubernetes.default.svc"}:${process.env.KUBERNETES_SERVICE_PORT || "443"}`;
const NAMESPACE = process.env.NAMESPACE;
const OBJECT = process.env.RELEASE_OBJECT;
const WEB = process.env.WEB_DEPLOYMENT;
const ADMIN = process.env.POSTGRES_USER || "postgres";
const APP = process.env.APP_DB_USER || "eahub_app";
const KEYS = { admin: "postgres-password", app: "app-db-password" };

const log = (m) => console.log(`${new Date().toISOString()} [db-password] ${m}`);
const b64 = (s) => Buffer.from(s, "utf8").toString("base64");
const unb64 = (s) => (s ? Buffer.from(s, "base64").toString("utf8") : "");
const ident = (s) => `"${String(s).replace(/"/g, '""')}"`;
/** 48 hex digits: safe in a SQL literal and in any connection string. */
const newPassword = () => randomBytes(24).toString("hex");

async function kube(method, path, body) {
  const token = (await readFile(`${SA}/token`, "utf8")).trim();
  const r = await fetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      ...(body ? { "content-type": "application/merge-patch+json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error(`Kubernetes ${method} ${path}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
const secretPath = () => `/api/v1/namespaces/${NAMESPACE}/secrets/${OBJECT}`;
const readSecret = async () => (await kube("GET", secretPath())).data ?? {};
const patchSecret = (data) => kube("PATCH", secretPath(), { data });

function connect(password) {
  return postgres({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME || "eahub",
    username: ADMIN,
    password,
    ssl: process.env.DB_SSLMODE && process.env.DB_SSLMODE !== "disable" ? "prefer" : false,
    max: 1,
    connect_timeout: 10,
    idle_timeout: 5,
    onnotice: () => {},
  });
}

/** A connection as the superuser: the Secret's password, else the one before a change. */
async function signIn(data) {
  for (const key of [KEYS.admin, `${KEYS.admin}-previous`]) {
    const password = unb64(data[key]);
    if (!password) continue;
    const sql = connect(password);
    try {
      await sql`select 1`;
      return { sql, current: key === KEYS.admin };
    } catch (e) {
      await sql.end({ timeout: 1 }).catch(() => {});
      if (e?.code !== "28P01") throw e; // not "password authentication failed"
    }
  }
  throw new Error("neither the Secret's superuser password nor the previous one is accepted");
}

/** Sets the Secret's passwords in the database (one transaction). */
async function applyToDatabase(sql, data) {
  await sql.begin(async (tx) => {
    await tx.unsafe(`alter role ${ident(ADMIN)} with password '${unb64(data[KEYS.admin])}'`);
    await tx.unsafe(`alter role ${ident(APP)} with password '${unb64(data[KEYS.app])}'`);
  });
}

async function restartWeb() {
  await kube("PATCH", `/apis/apps/v1/namespaces/${NAMESPACE}/deployments/${WEB}`, {
    spec: { template: { metadata: { annotations: { "ea-hub/db-password-changed": new Date().toISOString() } } } },
  });
}

async function finish(sql, id, status, detail) {
  await sql`update selfhost_ops.jobs set status = ${status}, finished_at = now(),
    detail = left(${detail}, 300) where id = ${id}::bigint`;
  log(`task ${id}: ${status}: ${detail}`);
}

async function change(sql, id) {
  const before = await readSecret();
  if (!before[KEYS.admin] || !before[KEYS.app]) throw new Error(`the release Secret lacks ${KEYS.admin} or ${KEYS.app}`);
  const next = {
    [KEYS.admin]: b64(newPassword()),
    [KEYS.app]: b64(newPassword()),
    [`${KEYS.admin}-previous`]: before[KEYS.admin],
    [`${KEYS.app}-previous`]: before[KEYS.app],
  };
  await patchSecret(next);
  try {
    await applyToDatabase(sql, next);
  } catch (e) {
    await patchSecret({ [KEYS.admin]: before[KEYS.admin], [KEYS.app]: before[KEYS.app] }).catch((p) =>
      log(`could not put the Secret back: ${p.message}`),
    );
    throw e;
  }
  await restartWeb();
  await finish(sql, id, "done", "new database passwords are set; the site restarts with them (about a minute)");
}

async function round() {
  const data = await readSecret();
  const { sql, current } = await signIn(data);
  try {
    await sql`insert into selfhost_ops.state (key, value) values ('db_password_agent', 'kubernetes')
      on conflict (key) do update set value = excluded.value, updated_at = now()`;
    // A change cut off between the Secret and the database: the database still has the
    // previous superuser password. Finish it with the Secret's values.
    if (!current) {
      log("an earlier change was interrupted: applying the Secret's passwords to the database");
      await applyToDatabase(sql, data);
      await restartWeb();
    }
    const stale = await sql`update selfhost_ops.jobs set status = 'failed', finished_at = now(),
        detail = case when status = 'running' then 'interrupted (the agent restarted)'
          else 'not started within 15 minutes' end
      where kind = 'db-password' and (status = 'running'
        or (status = 'pending' and created_at < now() - interval '15 minutes'))
      returning id`;
    if (stale.length && !current) {
      await sql`update selfhost_ops.jobs set status = 'done',
        detail = 'new database passwords are set (finished after an interruption)'
        where id = ${stale[0].id}`;
    }
    const [job] = await sql`update selfhost_ops.jobs set status = 'running', started_at = now()
      where id = (select id from selfhost_ops.jobs where kind = 'db-password' and status = 'pending'
        order by id limit 1 for update skip locked)
      returning id::text`;
    if (!job) return;
    log(`task ${job.id}: new database passwords requested in the admin panel`);
    try {
      await change(sql, job.id);
    } catch (e) {
      await finish(sql, job.id, "failed", `nothing changed: ${e.message}`).catch(() => {});
    }
  } finally {
    await sql.end({ timeout: 5 }).catch(() => {});
  }
}

for (const name of ["NAMESPACE", "RELEASE_OBJECT", "WEB_DEPLOYMENT", "DB_HOST"]) {
  if (!process.env[name]) {
    console.error(`[db-password] ${name} is not set`);
    process.exit(1);
  }
}
log("watching for requests from the admin panel");
for (;;) {
  await round().catch((e) => log(`round failed: ${e.message}`));
  await new Promise((r) => setTimeout(r, 15_000));
}
