import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { validate } from '../../middlewares/validate.js';
import {
  listNotificationsQuerySchema,
  notificationIdParamsSchema,
} from './notifications.validator.js';
import {
  getMyNotifications,
  getMyUnreadCount,
  markAsRead,
  markAllAsRead,
} from './notifications.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', validate({ query: listNotificationsQuerySchema }), getMyNotifications);
router.get('/unread-count', getMyUnreadCount);
router.patch('/:id/read', validate({ params: notificationIdParamsSchema }), markAsRead);
router.post('/read-all', markAllAsRead);

export default router;
