import { createVercelHandler, routeId } from '../../../backend/vercelHandler.js';

export default createVercelHandler((req) => `/api/tasks/${encodeURIComponent(routeId(req) || '')}/status`);
