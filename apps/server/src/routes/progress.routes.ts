import { Router } from 'express';
import { getMyProgress, updateTopicProgress } from '../controllers/progress.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(requireAuth, requireRole('student'));
router.get('/', asyncHandler(getMyProgress));
router.patch('/topics/:topicId', asyncHandler(updateTopicProgress));

export default router;
