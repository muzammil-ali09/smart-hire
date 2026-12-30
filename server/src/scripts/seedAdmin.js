import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { logger } from '../services/logger.service.js';
import { User } from '../modules/users/user.model.js';
import { ROLES, USER_STATUSES } from '../utils/constants.js';

async function seedAdmin() {
  const email = env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.SEED_ADMIN_PASSWORD?.trim();

  if (!email) {
    throw new Error('SEED_ADMIN_EMAIL must be set in environment.');
  }

  if (!password || password.length < 12) {
    throw new Error(
      'SEED_ADMIN_PASSWORD must be set in environment and be at least 12 characters long.'
    );
  }

  await connectDB();

  const existing = await User.findOne({ email });
  if (existing) {
    logger.info({ email, role: existing.role }, 'Admin user already exists; skipping seed.');
    await disconnectDB();
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await User.create({
    email,
    passwordHash,
    firstName: 'System',
    lastName: 'Administrator',
    role: ROLES.ADMIN,
    status: USER_STATUSES.ACTIVE,
    isEmailVerified: true,
    department: 'Administration',
    jobTitle: 'Platform Administrator',
    timezone: 'UTC',
  });

  logger.info({ id: String(admin._id), email: admin.email }, 'Initial admin user seeded successfully');
  await disconnectDB();
}

seedAdmin().catch(async (err) => {
  logger.error({ err }, 'Admin seed failed');
  await disconnectDB().catch(() => {});
  process.exit(1);
});
