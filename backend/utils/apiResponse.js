export function sendApiError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

export function apiErrorMessage(error, fallback = 'Request failed. Please try again.') {
  return error?.response?.data?.error?.message
    || error?.response?.data?.message
    || fallback;
}
