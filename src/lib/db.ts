import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __riteflowAuthPool?: Pool;
  __riteflowAppPool?: Pool;
};

function cleanConnectionString(value: string | undefined) {
  const trimmed = value?.trim();
  if (!trimmed) return "";
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function getAuthPool() {
  const connectionString = cleanConnectionString(process.env.AUTH_DATABASE_URL);
  if (!connectionString) return null;
  if (!globalForDb.__riteflowAuthPool) {
    globalForDb.__riteflowAuthPool = new Pool({
      connectionString,
      max: 5,
      connectionTimeoutMillis: 10_000,
    });
  }
  return globalForDb.__riteflowAuthPool;
}

export function getAppPool() {
  const appUrl = cleanConnectionString(process.env.DATABASE_URL);
  const authUrl = cleanConnectionString(process.env.AUTH_DATABASE_URL);
  if (!appUrl) return getAuthPool();
  if (authUrl && appUrl === authUrl) return getAuthPool();
  if (!globalForDb.__riteflowAppPool) {
    globalForDb.__riteflowAppPool = new Pool({
      connectionString: appUrl,
      max: 5,
      connectionTimeoutMillis: 10_000,
    });
  }
  return globalForDb.__riteflowAppPool;
}

export function getPool() {
  return getAuthPool();
}
