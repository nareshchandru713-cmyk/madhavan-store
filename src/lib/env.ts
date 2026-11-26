import os from "node:os";
import path from "node:path";

// Runtime-only paths (database file, uploads) are excluded from build-time file tracing.

/**
 * "demo"       – local/demo environment. Seeding of sample customers, orders,
 *                reviews and coupons is allowed and the UI shows a demo notice.
 * "production" – real store. Demo seeding is refused and quick demo logins are off.
 */
export type AppEnv = "demo" | "production";

export function getAppEnv(): AppEnv {
  return process.env.APP_ENV === "production" ? "production" : "demo";
}

export function isDemoEnv(): boolean {
  return getAppEnv() === "demo";
}

const REMOTE = /^(libsql|https?|wss?):\/\//;

export type DatabaseConfig = {
  url: string;
  authToken?: string;
  /** A hosted libSQL/Turso database. */
  remote: boolean;
  /** A throwaway per-instance file (serverless host without a hosted database). */
  ephemeral: boolean;
};

/**
 * Database location:
 * 1. a hosted libSQL/Turso database when TURSO_DATABASE_URL (or a libsql:// DATABASE_URL) is set;
 * 2. the SQLite file at DATABASE_PATH;
 * 3. demo only — on Vercel, a temporary file in /tmp that each server instance seeds on
 *    first use (the deployment folder is read-only and /tmp is not shared or kept);
 * 4. demo only — data/demo.sqlite.
 */
export function getDatabaseConfig(): DatabaseConfig {
  const url = (process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL || process.env.DATABASE_URL || "").trim();
  const authToken = (process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN || "").trim() || undefined;
  if (REMOTE.test(url)) return { url, authToken, remote: true, ephemeral: false };
  if (url.startsWith("file:")) return { url, remote: false, ephemeral: false };

  const configured = process.env.DATABASE_PATH?.trim();
  if (configured) return { url: `file:${path.resolve(/* turbopackIgnore: true */ process.cwd(), configured)}`, remote: false, ephemeral: false };
  if (getAppEnv() === "production") {
    throw new Error("Set TURSO_DATABASE_URL (or DATABASE_PATH) when APP_ENV=production — the default database file is reserved for demo data.");
  }
  if (process.env.VERCEL) {
    return { url: `file:${path.join(os.tmpdir(), "madhavan", "demo.sqlite")}`, remote: false, ephemeral: true };
  }
  return { url: `file:${path.resolve(/* turbopackIgnore: true */ process.cwd(), "data", "demo.sqlite")}`, remote: false, ephemeral: false };
}

/** True when the store runs on a temporary database whose changes don't last. */
export function isEphemeralDatabase(): boolean {
  try {
    return getDatabaseConfig().ephemeral;
  } catch {
    return false;
  }
}

export function getUploadDir(): string {
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOAD_DIR?.trim() || path.join("storage", "uploads"));
}

/** Where admin image uploads go: Vercel Blob when deployed on Vercel, the local disk otherwise. */
export function uploadStorage(): "blob" | "local" {
  const configured = process.env.UPLOAD_STORAGE?.trim();
  if (configured === "blob" || configured === "local") return configured;
  return process.env.VERCEL && process.env.BLOB_READ_WRITE_TOKEN ? "blob" : "local";
}

/** One-click "Continue as demo shopper" on the sign-in page (demo environment only). */
export function demoQuickLoginEnabled(): boolean {
  return isDemoEnv() && process.env.DEMO_QUICK_LOGIN !== "false";
}

/** One-click "Continue as demo admin" — turn off with DEMO_ADMIN_QUICK_LOGIN=false on public deployments. */
export function demoAdminQuickLoginEnabled(): boolean {
  return demoQuickLoginEnabled() && process.env.DEMO_ADMIN_QUICK_LOGIN !== "false";
}
