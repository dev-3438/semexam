import { Router } from 'express';
import { User } from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get(
  '/overview',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const [studentCount, adminCount] = await Promise.all([
      User.countDocuments({ role: 'student', isActive: true }),
      User.countDocuments({ role: 'admin', isActive: true })
    ]);

    res.status(200).json({
      studentCount,
      adminCount,
      totalActiveAccounts: studentCount + adminCount
    });
  })
);

export default router;
