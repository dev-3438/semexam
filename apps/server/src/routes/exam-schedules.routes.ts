import { Router } from 'express';
import { createExamSchedule, deleteExamSchedule, listExamSchedules, updateExamSchedule } from '../controllers/exam-schedule.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(requireAuth);
router.get('/', asyncHandler(listExamSchedules));
router.post('/', requireRole('admin'), asyncHandler(createExamSchedule));
router.patch('/:scheduleId', requireRole('admin'), asyncHandler(updateExamSchedule));
router.delete('/:scheduleId', requireRole('admin'), asyncHandler(deleteExamSchedule));

export default router;
