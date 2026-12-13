import { Router } from 'express';
import { createSubject, deleteSubject, getSubject, listSubjects, updateSubject } from '../controllers/subject.controller.js';
import { createUnit } from '../controllers/unit.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(requireAuth);
router.get('/', asyncHandler(listSubjects));
router.get('/:subjectId', asyncHandler(getSubject));
router.post('/', requireRole('admin'), asyncHandler(createSubject));
router.patch('/:subjectId', requireRole('admin'), asyncHandler(updateSubject));
router.delete('/:subjectId', requireRole('admin'), asyncHandler(deleteSubject));
router.post('/:subjectId/units', requireRole('admin'), asyncHandler(createUnit));

export default router;
