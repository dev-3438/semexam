import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { askAcademicDoubt } from '../controllers/ai.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

const tutorLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator(req) {
    return req.currentUser ? `student:${req.currentUser._id.toString()}` : 'anonymous';
  },
  message: { message: 'AI tutor request limit reached. Please wait before asking another question.' }
});

router.use(requireAuth, requireRole('student'), tutorLimiter);
router.post('/doubts', asyncHandler(askAcademicDoubt));

export default router;
