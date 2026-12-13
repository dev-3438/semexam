import { Router } from 'express';
import {
  getAttempt,
  listMyAttempts,
  startAttempt,
  submitAttempt,
  updateAttemptAnswer
} from '../controllers/test-attempt.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(requireAuth, requireRole('student'));
router.get('/', asyncHandler(listMyAttempts));
router.post('/', asyncHandler(startAttempt));
router.get('/:attemptId', asyncHandler(getAttempt));
router.patch('/:attemptId/answers', asyncHandler(updateAttemptAnswer));
router.post('/:attemptId/submit', asyncHandler(submitAttempt));

export default router;
