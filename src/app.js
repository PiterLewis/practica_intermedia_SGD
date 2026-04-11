import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import { config } from './config/index.js';
import userRoutes from './routes/user.routes.js';
import { errorHandler } from './middleware/error-handler.js';
import { setupSwagger } from './docs/swagger.js';

const app = express();

// ─── Security headers ────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: config.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: true, message: 'Demasiadas peticiones, intenta más tarde', code: 'RATE_LIMIT' },
  })
);

// ─── Body parsing ─────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ─── NoSQL injection sanitization (must run after body parsing) ───────────────
app.use(mongoSanitize());

// ─── Static ──────────────────────────────────────────────────────────────────
app.use('/uploads', express.static('uploads'));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/user', userRoutes);

// ─── Docs ─────────────────────────────────────────────────────────────────────
setupSwagger(app);

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: true, message: 'Ruta no encontrada', code: 'NOT_FOUND' });
});

// ─── Error handler ────────────────────────────────────────────────────────────
app.use(errorHandler);

export default app;
