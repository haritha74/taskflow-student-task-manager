import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://localhost:5175,http://127.0.0.1:5175')
  .split(',').map((origin) => origin.trim()).filter(Boolean);
app.use((req, res, next) => {
  const origin = req.get('origin');
  const sameOrigin = origin && origin === `${req.protocol}://${req.get('host')}`;
  cors({ origin: !origin || sameOrigin || allowedOrigins.includes(origin) ? origin || false : false, credentials: true })(req, res, next);
});
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api', notFound);

// The local Express server serves the Vite build. Vercel serves that build as
// static output and routes only /api/* to the function.
if (process.env.VERCEL !== '1') {
  const frontendDist = fileURLToPath(new URL('../frontend/dist', import.meta.url));
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get('*', (req, res) => res.sendFile(fileURLToPath(new URL('../frontend/dist/index.html', import.meta.url))));
  }
}
app.use(notFound);
app.use(errorHandler);

export default app;
