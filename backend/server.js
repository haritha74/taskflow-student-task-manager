import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDatabase } from './config/database.js';
import taskRoutes from './routes/taskRoutes.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '20kb' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/tasks', taskRoutes);
app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT) || 5000;
try {
  await connectDatabase();
  const server = app.listen(port, () => console.log(`TaskFlow API listening on port ${port}`));
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. TaskFlow is probably already running. Use the existing server, or stop it before starting another.`);
    } else {
      console.error(`API server could not start: ${error.message}`);
    }
    process.exitCode = 1;
  });
} catch (error) {
  console.error(`Database connection failed: ${error.message}`);
  process.exitCode = 1;
}
