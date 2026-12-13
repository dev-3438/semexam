import { Router } from 'express';
import { deleteTopic, updateTopic } from '../controllers/topic.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));
router.patch('/:topicId', asyncHandler(updateTopic));
router.delete('/:topicId', asyncHandler(deleteTopic));

export default router;
