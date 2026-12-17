import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/database.js';

const port = Number(process.env.PORT) || 5000;
try {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be set to a random string of at least 32 characters.');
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
