import mysql, { Pool, PoolOptions, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { env } from '../config/env';

const poolOptions: PoolOptions = {
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: env.DB_WAIT_FOR_CONNECTIONS,
  connectionLimit: process.env.VERCEL ? 3 : env.DB_CONNECTION_LIMIT,
  queueLimit: env.DB_QUEUE_LIMIT,
  connectTimeout: 10000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  multipleStatements: true,
};

export const pool: Pool = mysql.createPool(poolOptions);

/**
 * Executes a query using MySQL prepared statements (server-side parameterized query).
 * Protects against SQL injection and reuses query plans.
 */
export async function executePrepared<T extends RowDataPacket[] | ResultSetHeader>(
  sql: string,
  params: unknown[] = []
): Promise<[T, mysql.FieldPacket[]]> {
  return pool.execute<T>(sql, params as (string | number | boolean | Date | Buffer | null)[]);
}

/**
 * Checks MySQL database connectivity by executing a lightweight ping query.
 */
export async function checkConnection(): Promise<{ ok: boolean; latencyMs?: number; error?: string }> {
  const startTime = Date.now();
  try {
    const connection = await pool.getConnection();
    try {
      await connection.query('SELECT 1 AS alive');
      const latencyMs = Date.now() - startTime;
      return { ok: true, latencyMs };
    } finally {
      connection.release();
    }
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unknown database error';
    return { ok: false, error };
  }
}

/**
 * Gracefully shuts down the connection pool.
 */
export async function closePool(): Promise<void> {
  await pool.end();
}

