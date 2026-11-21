import bcrypt from 'bcryptjs';
import { executePrepared, closePool } from '../db/pool';

async function main() {
  const email = 'dwamena@admin.com';
  const password = 'Dwamena1234';
  const fullName = 'Dwamena Admin';
  const role = 'super_admin';
  const accountStatus = 'active';

  console.log(`🔒 Hashing credentials for ${email}...`);
  const saltRounds = 10;
  const passwordHash = await bcrypt.hash(password, saltRounds);

  console.log(`Connecting to database and provisioning user...`);
  try {
    const [existing] = await executePrepared<any[]>(
      'SELECT id, email, role FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (existing && existing.length > 0) {
      console.log(`User ${email} already exists (id: ${existing[0].id}). Updating password and role to ${role}...`);
      await executePrepared(
        'UPDATE users SET password_hash = ?, role = ?, account_status = ?, full_name = ? WHERE email = ?',
        [passwordHash, role, accountStatus, fullName, email]
      );
      console.log(`✅ User ${email} successfully updated to ${role} with new credentials.`);
    } else {
      console.log(`Creating new user ${email}...`);
      await executePrepared(
        'INSERT INTO users (email, password_hash, full_name, role, account_status) VALUES (?, ?, ?, ?, ?)',
        [email, passwordHash, fullName, role, accountStatus]
      );
      console.log(`✅ User ${email} successfully created with role ${role}.`);
    }

    // Verify user can be queried and password matches
    const [verify] = await executePrepared<any[]>(
      'SELECT id, email, password_hash, role, account_status FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (verify && verify.length > 0) {
      const isMatch = await bcrypt.compare(password, verify[0].password_hash);
      console.log(`🔑 Verification check: Password matches = ${isMatch}, Role = ${verify[0].role}`);
    }
  } catch (err) {
    console.error('❌ Failed to provision admin user:', err);
  } finally {
    await closePool();
  }
}

main();

