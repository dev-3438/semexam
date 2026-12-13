import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import adminRoutes from './routes/admin.routes.js';
import authRoutes from './routes/auth.routes.js';
import healthRoutes from './routes/health.routes.js';
import subjectsRoutes from './routes/subjects.routes.js';
import unitsRoutes from './routes/units.routes.js';
import topicsRoutes from './routes/topics.routes.js';
import progressRoutes from './routes/progress.routes.js';
import materialsRoutes from './routes/materials.routes.js';
import questionsRoutes from './routes/questions.routes.js';
import mockTestsRoutes from './routes/mock-tests.routes.js';
import testAttemptsRoutes from './routes/test-attempts.routes.js';
import aiRoutes from './routes/ai.routes.js';
import examSchedulesRoutes from './routes/exam-schedules.routes.js';
import { createMutationOriginGuard, normalizeOrigin } from './middleware/origin.middleware.js';

const app = express();
const allowedOrigins = new Set(
  env.CLIENT_ORIGIN.split(',').map(normalizeOrigin).filter(Boolean)
);

app.disable('x-powered-by');
if (env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(helmet());
if (env.NODE_ENV === 'production') app.use('/api', createMutationOriginGuard(allowedOrigins));
app.use(
  cors({
    origin(origin, callback) {
      // Local Vite previews are proxied through the development server; enforce the
      // configured origin allowlist for browser-facing production deployments.
      if (!origin || env.NODE_ENV !== 'production' || allowedOrigins.has(normalizeOrigin(origin))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false
  })
);

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/subjects', subjectsRoutes);
app.use('/api/units', unitsRoutes);
app.use('/api/topics', topicsRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/materials', materialsRoutes);
app.use('/api/questions', questionsRoutes);
app.use('/api/mock-tests', mockTestsRoutes);
app.use('/api/test-attempts', testAttemptsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/exam-schedules', examSchedulesRoutes);
app.use('/api', notFoundHandler);
app.use(errorHandler);

export default app;
