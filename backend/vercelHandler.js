import app from './app.js';
import { connectDatabase } from './config/database.js';
import { sendApiError } from './utils/apiResponse.js';

function requestSearch(req) {
  try {
    return new URL(req.url || '/', 'http://vercel.local').search;
  } catch {
    return '';
  }
}

export function createVercelHandler(resolveRoute) {
  return async function taskFlowApi(req, res) {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      return sendApiError(res, 500, 'SERVER_CONFIGURATION', 'The API is not configured correctly.');
    }

    try {
      await connectDatabase();
    } catch (error) {
      console.error(`Database connection failed: ${error.message}`);
      return sendApiError(res, 503, 'DATABASE_UNAVAILABLE', 'Database is temporarily unavailable.');
    }

    const route = typeof resolveRoute === 'function' ? resolveRoute(req) : resolveRoute;
    req.url = `${route}${requestSearch(req)}`;
    return app(req, res);
  };
}

export function routeId(req) {
  const id = req.query?.id;
  return Array.isArray(id) ? id[0] : id;
}
