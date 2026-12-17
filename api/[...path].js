import app from '../backend/app.js';
import { connectDatabase } from '../backend/config/database.js';

export default async function taskFlowApi(req, res) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    return res.status(500).json({ message: 'JWT_SECRET is not configured.' });
  }
  try {
    await connectDatabase();
  } catch (error) {
    console.error(`Database connection failed: ${error.message}`);
    return res.status(503).json({ message: 'Database is temporarily unavailable.' });
  }
  return app(req, res);
}
