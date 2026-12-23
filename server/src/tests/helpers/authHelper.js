import bcrypt from 'bcryptjs';
import { User } from '../../modules/users/user.model.js';
import { signAccessToken } from '../../services/token.service.js';
import { ROLES, USER_STATUSES } from '../../utils/constants.js';

export async function createTestUser({
  email = `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`,
  password = 'Password1!',
  firstName = 'Test',
  lastName = 'User',
  role = ROLES.CANDIDATE,
  status = USER_STATUSES.ACTIVE,
  isEmailVerified = true,
  department = 'Engineering',
} = {}) {
  const passwordHash = await bcrypt.hash(password, 4);
  const user = await User.create({
    email: email.toLowerCase(),
    passwordHash,
    firstName,
    lastName,
    role,
    status,
    isEmailVerified,
    department,
    timezone: 'UTC',
  });
  const accessToken = signAccessToken(user);
  return { user, accessToken, authHeader: `Bearer ${accessToken}` };
}
