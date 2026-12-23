import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { ROLES } from '../../utils/constants.js';
import {
  userIdParamsSchema,
  updateMeSchema,
  listUsersQuerySchema,
  staffOptionsQuerySchema,
  changeRoleSchema,
  changeStatusSchema,
} from './users.validator.js';
import {
  getMe,
  patchMe,
  getUsers,
  getStaffOptionsList,
  getUser,
  patchUserRole,
  patchUserStatus,
} from './users.controller.js';

const router = Router();

router.use(authenticate);

router.get('/me', getMe);
router.patch('/me', validate({ body: updateMeSchema }), patchMe);

router.get(
  '/staff-options',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER),
  validate({ query: staffOptionsQuerySchema }),
  getStaffOptionsList
);

router.get(
  '/',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER),
  validate({ query: listUsersQuerySchema }),
  getUsers
);

router.get(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.HR_MANAGER),
  validate({ params: userIdParamsSchema }),
  getUser
);

router.patch(
  '/:id/role',
  authorize(ROLES.ADMIN),
  validate({ params: userIdParamsSchema, body: changeRoleSchema }),
  patchUserRole
);

router.patch(
  '/:id/status',
  authorize(ROLES.ADMIN),
  validate({ params: userIdParamsSchema, body: changeStatusSchema }),
  patchUserStatus
);

export default router;
