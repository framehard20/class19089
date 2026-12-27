import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/** Cualquier driver de Postgres: postgres.js en producción, PGlite en los tests. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

declare global {
  interface CloudflareEnv {
    /** Conexión a la base de datos que mantiene Cloudflare */
    HYPERDRIVE?: { connectionString: string };
  }
}

const inRequest = new WeakMap<object, Db>();
let shared: Db | undefined;

export function getDb(): Db {
  const cloudflare = cloudflareContext();
  if (!cloudflare) return (shared ??= connect(databaseUrl()));

  // Cloudflare no deja usar en una petición una conexión abierta en otra
  let db = inRequest.get(cloudflare.ctx);
  if (!db) {
    db = connect(databaseUrl());
    inRequest.set(cloudflare.ctx, db);
  }
  return db;
}

/** La que da Cloudflare o, fuera de él, `DATABASE_URL`. */
export const databaseUrl = () => cloudflareContext()?.env.HYPERDRIVE?.connectionString ?? process.env.DATABASE_URL;

function connect(url: string | undefined): Db {
  if (!url) throw new Error("Falta la conexión a la base de datos");
  return drizzle(postgres(url, { prepare: false, max: 5, fetch_types: false }), { schema });
}

function cloudflareContext() {
  try {
    return getCloudflareContext();
  } catch {
    return undefined;
  }
}
