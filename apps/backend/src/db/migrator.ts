import fs from 'fs/promises';
import path from 'path';
import { RowDataPacket } from 'mysql2/promise';
import { pool, checkConnection } from './pool';

export interface MigrationRecord extends RowDataPacket {
  id: number;
  version: string;
  name: string;
  applied_at: Date;
  execution_time_ms: number;
}

export interface MigrationResult {
  version: string;
  name: string;
  status: 'applied' | 'skipped' | 'failed';
  executionTimeMs?: number;
  error?: string;
}

export class DatabaseMigrator {
  private migrationsDir: string;

  constructor(migrationsDir?: string) {
    // Default to database/migrations at workspace root
    this.migrationsDir =
      migrationsDir || path.resolve(process.cwd(), '../../database/migrations');
    if (!path.isAbsolute(this.migrationsDir)) {
      this.migrationsDir = path.resolve(process.cwd(), this.migrationsDir);
    }
  }

  /**
   * Ensures the schema_migrations table exists for tracking migration history.
   */
  public async ensureMigrationsTable(): Promise<void> {
    const ddl = `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        version VARCHAR(255) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        execution_time_ms INT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    await pool.query(ddl);
  }

  /**
   * Retrieves the list of already applied migration versions.
   */
  public async getAppliedMigrations(): Promise<MigrationRecord[]> {
    await this.ensureMigrationsTable();
    const [rows] = await pool.query<MigrationRecord[]>(
      'SELECT id, version, name, applied_at, execution_time_ms FROM schema_migrations ORDER BY version ASC'
    );
    return rows;
  }

  /**
   * Reads available .sql migration files from the migrations directory.
   */
  public async getAvailableMigrationFiles(): Promise<{ version: string; name: string; fullPath: string }[]> {
    try {
      const files = await fs.readdir(this.migrationsDir);
      const sqlFiles = files
        .filter((f) => f.endsWith('.sql'))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

      return sqlFiles.map((file) => {
        const parts = file.split('_');
        const version = parts[0] || file;
        return {
          version,
          name: file,
          fullPath: path.join(this.migrationsDir, file),
        };
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`Failed to read migrations directory (${this.migrationsDir}): ${message}`);
    }
  }

  /**
   * Runs all pending migrations in order.
   */
  public async migrate(): Promise<MigrationResult[]> {
    const connCheck = await checkConnection();
    if (!connCheck.ok) {
      throw new Error(`Cannot run migrations: Database is unreachable. Details: ${connCheck.error}`);
    }

    await this.ensureMigrationsTable();
    const applied = await this.getAppliedMigrations();
    const appliedSet = new Set(applied.map((m) => m.version));

    const files = await this.getAvailableMigrationFiles();
    const results: MigrationResult[] = [];

    for (const file of files) {
      if (appliedSet.has(file.version)) {
        results.push({
          version: file.version,
          name: file.name,
          status: 'skipped',
        });
        continue;
      }

      const sqlContent = await fs.readFile(file.fullPath, 'utf-8');
      const connection = await pool.getConnection();
      const startTime = Date.now();

      try {
        await connection.beginTransaction();

        await connection.query(sqlContent);

        const executionTimeMs = Date.now() - startTime;

        await connection.execute(
          'INSERT INTO schema_migrations (version, name, execution_time_ms) VALUES (?, ?, ?)',
          [file.version, file.name, executionTimeMs]
        );

        await connection.commit();

        results.push({
          version: file.version,
          name: file.name,
          status: 'applied',
          executionTimeMs,
        });
      } catch (err) {
        await connection.rollback();
        const errorMessage = err instanceof Error ? err.message : String(err);
        results.push({
          version: file.version,
          name: file.name,
          status: 'failed',
          error: errorMessage,
        });
        throw new Error(
          `Migration ${file.name} failed and was rolled back: ${errorMessage}`
        );
      } finally {
        connection.release();
      }
    }

    return results;
  }
}

