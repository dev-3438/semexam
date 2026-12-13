import { Router } from 'express';
import { createTopic } from '../controllers/topic.controller.js';
import { deleteUnit, updateUnit } from '../controllers/unit.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));
router.patch('/:unitId', asyncHandler(updateUnit));
router.delete('/:unitId', asyncHandler(deleteUnit));
router.post('/:unitId/topics', asyncHandler(createTopic));

export default router;
