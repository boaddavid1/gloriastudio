import path from 'path';
import { DatabaseMigrator } from '../db/migrator';
import { closePool, checkConnection } from '../db/pool';

async function main() {
  console.log('🔍 Checking database migration status...');
  const migrationsDir = path.resolve(__dirname, '../../../../database/migrations');
  const migrator = new DatabaseMigrator(migrationsDir);

  try {
    const conn = await checkConnection();
    if (!conn.ok) {
      console.error(`❌ Database unreachable: ${conn.error}`);
      process.exitCode = 1;
      return;
    }

    const applied = await migrator.getAppliedMigrations();
    const available = await migrator.getAvailableMigrationFiles();
    const appliedMap = new Map(applied.map((m) => [m.version, m]));

    console.log('\nMigration History:');
    console.log('------------------------------------------------------------');
    for (const file of available) {
      const record = appliedMap.get(file.version);
      if (record) {
        console.log(
          ` ✅ [APPLIED]  ${file.name.padEnd(40)} (applied at: ${new Date(
            record.applied_at
          ).toISOString()})`
        );
      } else {
        console.log(` ⏳ [PENDING]  ${file.name.padEnd(40)} (not yet executed)`);
      }
    }
    console.log('------------------------------------------------------------\n');
  } catch (error) {
    console.error('❌ Status check failed:');
    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(String(error));
    }
    process.exitCode = 1;
  } finally {
    await closePool();
  }
}

if (require.main === module) {
  main();
}

