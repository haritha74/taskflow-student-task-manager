import { sendApiError } from '../utils/apiResponse.js';

export function notFound(req, res) {
  return sendApiError(res, 404, 'NOT_FOUND', 'The requested API route was not found.');
}
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') return sendApiError(res, 400, 'INVALID_JSON', 'Request body must contain valid JSON.');
  if (error.type === 'entity.too.large') return sendApiError(res, 413, 'BODY_TOO_LARGE', 'Request body is too large.');
  if (error.name === 'ValidationError' || error.name === 'CastError') return sendApiError(res, 400, 'VALIDATION_ERROR', 'Some submitted fields are invalid. Check the values and try again.');
  if (error.code === 11000) return sendApiError(res, 409, 'DUPLICATE_RESOURCE', 'A record with those details already exists.');
  console.error(error);
  return sendApiError(res, 500, 'INTERNAL_ERROR', 'Server error. Please try again.');
}
