import { Router } from 'express';
import { createMockTest, deleteMockTest, listMockTests, updateMockTest } from '../controllers/mock-test.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(requireAuth);
router.get('/', asyncHandler(listMockTests));
router.post('/', requireRole('admin'), asyncHandler(createMockTest));
router.patch('/:testId', requireRole('admin'), asyncHandler(updateMockTest));
router.delete('/:testId', requireRole('admin'), asyncHandler(deleteMockTest));

export default router;
