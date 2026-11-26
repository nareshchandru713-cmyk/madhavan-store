import { getDb, registerBootstrap, type DB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

// The first time the app opens an empty demo database it seeds it, so the
// store is fully populated on first launch.
registerBootstrap(ensureSeeded);

export function db(): DB {
  return getDb();
}

export type { DB, Queryable } from "@/lib/db";
