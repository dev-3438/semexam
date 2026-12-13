import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createMaterial, deleteMaterial, getMaterial, listMaterials } from '../controllers/material.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { pdfUpload } from '../middleware/pdf-upload.middleware.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Upload limit reached. Please wait before uploading another file.' }
});

router.use(requireAuth);
router.get('/', asyncHandler(listMaterials));
router.get('/:materialId', asyncHandler(getMaterial));
router.post('/', requireRole('admin'), uploadLimiter, pdfUpload.single('file'), asyncHandler(createMaterial));
router.delete('/:materialId', requireRole('admin'), asyncHandler(deleteMaterial));

export default router;
