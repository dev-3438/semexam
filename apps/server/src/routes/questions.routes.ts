import { Router } from 'express';
import { createQuestion, deleteQuestion, listQuestions, revealQuestionAnswer, updateQuestion } from '../controllers/question.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(requireAuth);
router.get('/', asyncHandler(listQuestions));
router.get('/:questionId/answer', asyncHandler(revealQuestionAnswer));
router.post('/', requireRole('admin'), asyncHandler(createQuestion));
router.patch('/:questionId', requireRole('admin'), asyncHandler(updateQuestion));
router.delete('/:questionId', requireRole('admin'), asyncHandler(deleteQuestion));

export default router;
