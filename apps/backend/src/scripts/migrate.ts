import path from 'path';
import { DatabaseMigrator } from '../db/migrator';
import { closePool } from '../db/pool';

async function main() {
  console.log('🔄 Starting database migration runner...');
  const migrationsDir = path.resolve(__dirname, '../../../../database/migrations');
  const migrator = new DatabaseMigrator(migrationsDir);

  try {
    const results = await migrator.migrate();
    console.log('\n📊 Migration Summary:');
    let appliedCount = 0;
    for (const r of results) {
      if (r.status === 'applied') {
        appliedCount++;
        console.log(` ✅ [APPLIED] ${r.name} (${r.executionTimeMs}ms)`);
      } else if (r.status === 'skipped') {
        console.log(` ⏩ [ALREADY APPLIED] ${r.name}`);
      } else {
        console.log(` ❌ [FAILED] ${r.name}: ${r.error}`);
      }
    }
    console.log(`\n🎉 Migrations complete. ${appliedCount} new migration(s) applied.\n`);
  } catch (error) {
    console.error('\n❌ Migration execution failed:');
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

