import { Pool, type PoolClient } from "pg";

export type StorageMode = "postgresql" | "local-json";

export function getPostgresUrl(): string | null {
  return (
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    null
  );
}

export function getStorageMode(): StorageMode {
  return getPostgresUrl() ? "postgresql" : "local-json";
}

export function isProductionBuildPhase(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

const globalForCmsPg = globalThis as unknown as {
  __flexewealthCmsPool?: Pool;
};

export function getPool(): Pool {
  if (!globalForCmsPg.__flexewealthCmsPool) {
    const connectionString = getPostgresUrl();
    if (!connectionString) {
      throw new Error("DATABASE_URL is not configured.");
    }
    globalForCmsPg.__flexewealthCmsPool = new Pool({
      connectionString,
      max: 12,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
  }
  return globalForCmsPg.__flexewealthCmsPool;
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
