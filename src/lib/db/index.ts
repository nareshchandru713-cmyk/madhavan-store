import { AsyncLocalStorage } from "node:async_hooks";
import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync, StatementSync } from "node:sqlite";
import type { ResultSet } from "@libsql/client";
import { getAppEnv, getDatabaseConfig } from "@/lib/env";
import { MIGRATIONS } from "./schema";

/**
 * Database access — the same SQLite dialect everywhere, and every call is async:
 *
 * - Database files (local development, tests, and the temporary per-instance
 *   database on Vercel) use Node's built-in SQLite module (`node:sqlite`), so no
 *   native add-on has to be installed or bundled.
 * - A hosted libSQL/Turso database (TURSO_DATABASE_URL) uses libSQL's HTTP client.
 */

export type Row = Record<string, unknown>;
type Value = null | string | number | bigint | Uint8Array;
type ArgValue = Value | boolean | undefined;
export type Args = ArgValue[] | Record<string, ArgValue>;
type BoundArgs = Value[] | Record<string, Value>;
export type RunResult = { changes: number; lastInsertRowid: number };
export type Statement = { sql: string; args?: Args; kind?: string };

export interface Queryable {
  get<T = Row>(sql: string, args?: Args): Promise<T | undefined>;
  all<T = Row>(sql: string, args?: Args): Promise<T[]>;
  run(sql: string, args?: Args): Promise<RunResult>;
}

export interface DB extends Queryable {
  readonly url: string;
  /** Run statements atomically; returns rows affected per statement. */
  batch(statements: Statement[]): Promise<number[]>;
  /** Run a multi-statement SQL script (migrations). */
  script(sql: string): Promise<void>;
  /** Interactive write transaction. Inside `fn`, use only the provided handle. */
  tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
  close(): void;
}

function normalize(args?: Args): BoundArgs {
  if (!args) return [];
  const fix = (v: ArgValue): Value => (v === undefined ? null : typeof v === "boolean" ? (v ? 1 : 0) : v);
  if (Array.isArray(args)) return args.map(fix);
  const out: Record<string, Value> = {};
  for (const [k, v] of Object.entries(args)) out[k] = fix(v);
  return out;
}

// ---------------------------------------------------------------- drivers

interface Executor {
  get(sql: string, args: BoundArgs): Promise<Row | undefined>;
  all(sql: string, args: BoundArgs): Promise<Row[]>;
  run(sql: string, args: BoundArgs): Promise<RunResult>;
}

interface TransactionHandle extends Executor {
  commit(): Promise<void>;
  rollback(): Promise<void>;
  close(): void;
}

interface Driver extends Executor {
  /** True when callers must serialise access (one in-process connection). */
  readonly serialised: boolean;
  batch(statements: Array<{ sql: string; args: BoundArgs }>): Promise<number[]>;
  script(sql: string): Promise<void>;
  begin(): Promise<TransactionHandle>;
  close(): void;
}

const MAX_CACHED_STATEMENTS = 400;

/** One `node:sqlite` connection with a small prepared-statement cache. */
class SqliteConnection {
  private readonly statements = new Map<string, StatementSync>();

  constructor(readonly db: DatabaseSync) {}

  private prepare(sql: string): StatementSync {
    let stmt = this.statements.get(sql);
    if (!stmt) {
      stmt = this.db.prepare(sql);
      // Callers may pass one parameter object to several statements; ignore names a statement doesn't use.
      stmt.setAllowUnknownNamedParameters(true);
      if (this.statements.size >= MAX_CACHED_STATEMENTS) this.statements.delete(this.statements.keys().next().value!);
      this.statements.set(sql, stmt);
    }
    return stmt;
  }

  // node:sqlite returns null-prototype row objects; copy them into plain objects so rows can be
  // passed straight to Client Components (React only serialises plain objects).
  get(sql: string, args: BoundArgs): Row | undefined {
    const stmt = this.prepare(sql);
    const row = Array.isArray(args) ? stmt.get(...args) : stmt.get(args);
    return row ? { ...row } : undefined;
  }

  all(sql: string, args: BoundArgs): Row[] {
    const stmt = this.prepare(sql);
    return (Array.isArray(args) ? stmt.all(...args) : stmt.all(args)).map((row) => ({ ...row }));
  }

  run(sql: string, args: BoundArgs): RunResult {
    const stmt = this.prepare(sql);
    const r = Array.isArray(args) ? stmt.run(...args) : stmt.run(args);
    return { changes: Number(r.changes), lastInsertRowid: Number(r.lastInsertRowid) };
  }

  rollbackQuietly() {
    try {
      if (this.db.isTransaction) this.db.exec("ROLLBACK");
    } catch {
      // Already rolled back by SQLite.
    }
  }
}

async function openSqliteFile(file: string): Promise<Driver> {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const { DatabaseSync } = await import("node:sqlite");
  const conn = new SqliteConnection(new DatabaseSync(file, { enableForeignKeyConstraints: true }));
  conn.db.exec("PRAGMA journal_mode = WAL");
  // Another process (e.g. `npm run db:seed` while the dev server runs) may briefly hold the write lock.
  conn.db.exec("PRAGMA busy_timeout = 5000");
  const exec: Executor = {
    get: async (sql, args) => conn.get(sql, args),
    all: async (sql, args) => conn.all(sql, args),
    run: async (sql, args) => conn.run(sql, args),
  };
  return {
    ...exec,
    serialised: true,
    async batch(statements) {
      // Synchronous from BEGIN to COMMIT, so nothing else can interleave.
      conn.db.exec("BEGIN IMMEDIATE");
      try {
        const counts = statements.map((s) => conn.run(s.sql, s.args).changes);
        conn.db.exec("COMMIT");
        return counts;
      } catch (err) {
        conn.rollbackQuietly();
        throw err;
      }
    },
    async script(sql) {
      conn.db.exec(sql);
    },
    async begin() {
      conn.db.exec("BEGIN IMMEDIATE");
      return {
        ...exec,
        commit: async () => conn.db.exec("COMMIT"),
        rollback: async () => conn.rollbackQuietly(),
        close: () => undefined,
      };
    },
    close() {
      if (conn.db.isOpen) conn.db.close();
    },
  };
}

function toRows(rs: ResultSet): Row[] {
  return rs.rows.map((r) => {
    const o: Row = {};
    rs.columns.forEach((c, i) => (o[c] = r[i]));
    return o;
  });
}

const runResult = (rs: ResultSet): RunResult => ({
  changes: rs.rowsAffected,
  lastInsertRowid: rs.lastInsertRowid == null ? 0 : Number(rs.lastInsertRowid),
});

/** Hosted libSQL/Turso over HTTP (pure JavaScript — nothing native to bundle). */
async function openLibsql(url: string, authToken?: string): Promise<Driver> {
  const { createClient } = await import("@libsql/client/web");
  const client = createClient({ url: url.replace(/^libsql:\/\//, "https://"), authToken, intMode: "number" });
  const executor = (target: { execute(stmt: { sql: string; args: BoundArgs }): Promise<ResultSet> }): Executor => ({
    get: async (sql, args) => toRows(await target.execute({ sql, args }))[0],
    all: async (sql, args) => toRows(await target.execute({ sql, args })),
    run: async (sql, args) => runResult(await target.execute({ sql, args })),
  });
  return {
    ...executor(client),
    serialised: false,
    async batch(statements) {
      return (await client.batch(statements, "write")).map((r) => r.rowsAffected);
    },
    async script(sql) {
      await client.executeMultiple(sql);
    },
    async begin() {
      const t = await client.transaction("write");
      return { ...executor(t), commit: () => t.commit(), rollback: () => t.rollback(), close: () => t.close() };
    },
    close() {
      client.close();
    },
  };
}

// ---------------------------------------------------------------- DB

/** Runs async work one at a time, in order. */
class Mutex {
  private tail: Promise<unknown> = Promise.resolve();
  run<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.tail.then(fn, fn);
    this.tail = next.catch(() => undefined);
    return next;
  }
}

const inTransaction = new AsyncLocalStorage<boolean>();

function assertNotInTransaction() {
  if (inTransaction.getStore()) {
    throw new Error("A query used the shared connection inside a transaction. Use the transaction handle passed to tx().");
  }
}

function fileFromUrl(url: string): string {
  return path.resolve(/* turbopackIgnore: true */ url.replace(/^file:(\/\/)?/, ""));
}

export function createDatabase(url: string, authToken?: string): DB {
  const opening = url.startsWith("file:") ? openSqliteFile(fileFromUrl(url)) : openLibsql(url, authToken);
  // Avoid an unhandled rejection before the first query awaits it.
  opening.catch(() => undefined);

  // A file database has one connection per process: every operation takes its turn, so a
  // transaction's statements never interleave with other requests' queries. (Each statement
  // is synchronous and fast, so waiting is brief.)
  const turns = new Mutex();
  const withDriver = async <T,>(fn: (d: Driver) => Promise<T>): Promise<T> => {
    assertNotInTransaction();
    const driver = await opening;
    return driver.serialised ? turns.run(() => fn(driver)) : fn(driver);
  };
  const handle = (e: Executor): Queryable => ({
    get: async <T,>(sql: string, args?: Args) => (await e.get(sql, normalize(args))) as T | undefined,
    all: async <T,>(sql: string, args?: Args) => (await e.all(sql, normalize(args))) as T[],
    run: (sql, args) => e.run(sql, normalize(args)),
  });

  return {
    url,
    get: <T,>(sql: string, args?: Args) => withDriver(async (d) => (await d.get(sql, normalize(args))) as T | undefined),
    all: <T,>(sql: string, args?: Args) => withDriver(async (d) => (await d.all(sql, normalize(args))) as T[]),
    run: (sql, args) => withDriver((d) => d.run(sql, normalize(args))),
    batch: (statements) =>
      statements.length ? withDriver((d) => d.batch(statements.map((s) => ({ sql: s.sql, args: normalize(s.args) })))) : Promise.resolve([]),
    script: (sql) => withDriver((d) => d.script(sql)),
    tx: <T,>(fn: (q: Queryable) => Promise<T>) =>
      withDriver(async (d) => {
        const t = await d.begin();
        try {
          const result = await inTransaction.run(true, () => fn(handle(t)));
          await t.commit();
          return result;
        } catch (err) {
          await t.rollback().catch(() => undefined);
          throw err;
        } finally {
          t.close();
        }
      }),
    close() {
      opening.then((d) => d.close()).catch(() => undefined);
    },
  };
}

// ---------------------------------------------------------------- migrations & meta

export async function migrate(db: DB): Promise<void> {
  await db.script("CREATE TABLE IF NOT EXISTS _migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)");
  let applied = (await db.get<{ v: number }>("SELECT COALESCE(MAX(version), 0) AS v FROM _migrations"))?.v ?? 0;
  if (applied === 0 && (await db.get("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'products'"))) {
    // Database created before migrations were tracked in a table: the initial schema is already present.
    await db.run("INSERT INTO _migrations (version, applied_at) VALUES (1, ?)", [new Date().toISOString()]);
    applied = 1;
  }
  for (let version = applied; version < MIGRATIONS.length; version++) {
    await db.script(MIGRATIONS[version]);
    await db.run("INSERT INTO _migrations (version, applied_at) VALUES (?, ?)", [version + 1, new Date().toISOString()]);
  }
  // The first process to create the database stamps which environment it belongs to.
  await db.run("INSERT INTO meta (key, value) VALUES ('environment', ?) ON CONFLICT(key) DO NOTHING", [getAppEnv()]);
}

export async function getMeta(q: Queryable, key: string): Promise<string | null> {
  return (await q.get<{ value: string }>("SELECT value FROM meta WHERE key = ?", [key]))?.value ?? null;
}

export async function setMeta(q: Queryable, key: string, value: string): Promise<void> {
  await q.run("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [key, value]);
}

/** Open a database and bring its schema up to date (scripts and tests). */
export async function openDatabase(url = getDatabaseConfig().url, authToken = getDatabaseConfig().authToken): Promise<DB> {
  const db = createDatabase(url, authToken);
  await migrate(db);
  return db;
}

// ---------------------------------------------------------------- shared server connection

type Holder = { key: string; db: DB; ready: Promise<void> };
const globalForDb = globalThis as unknown as { __madhavanDb?: Holder };

let bootstrapHook: ((db: DB) => Promise<void>) | null = null;

/** Registered by the seed module so the DB layer does not import catalogue data directly. */
export function registerBootstrap(hook: (db: DB) => Promise<void>): void {
  bootstrapHook = hook;
}

/**
 * Shared connection for the Next.js server. The first query waits for migrations
 * and, in a demo environment with an empty database, the automatic seed.
 */
export function getDb(): DB {
  const { url, authToken } = getDatabaseConfig();
  const key = `${url}|${authToken ? "auth" : ""}`;
  let holder = globalForDb.__madhavanDb;
  if (!holder || holder.key !== key) {
    const raw = createDatabase(url, authToken);
    const ready = (async () => {
      await migrate(raw);
      await bootstrapHook?.(raw);
    })();
    holder = { key, db: gate(raw, ready), ready };
    globalForDb.__madhavanDb = holder;
    ready.catch(() => {
      // Let the next request retry if start-up failed (e.g. a transient network error).
      if (globalForDb.__madhavanDb === holder) globalForDb.__madhavanDb = undefined;
    });
  }
  return holder.db;
}

function gate(raw: DB, ready: Promise<void>): DB {
  return {
    url: raw.url,
    get<T>(sql: string, args?: Args) {
      return ready.then(() => raw.get<T>(sql, args));
    },
    all<T>(sql: string, args?: Args) {
      return ready.then(() => raw.all<T>(sql, args));
    },
    run: (sql, args) => ready.then(() => raw.run(sql, args)),
    batch: (statements) => ready.then(() => raw.batch(statements)),
    script: (sql) => ready.then(() => raw.script(sql)),
    tx<T>(fn: (q: Queryable) => Promise<T>) {
      return ready.then(() => raw.tx(fn));
    },
    close: () => raw.close(),
  };
}

export const nowIso = () => new Date().toISOString();
