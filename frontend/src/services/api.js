import axios from 'axios';

/**
 * Central Axios instance for the LG5 frontend.
 *
 * - baseURL: resolved from VITE_API_BASE_URL, falling back to a relative "/api"
 *   so the Vite dev-server proxy can forward requests to the backend without
 *   triggering CORS (the backend does not configure CORS headers).
 * - Request interceptor: attaches Authorization: Bearer <token> from localStorage.
 * - Response interceptor: surfaces 401 (expired/invalid token) so the auth layer
 *   can clear the session and redirect to login.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Attach JWT Bearer token on every request (exact format expected by backend authMiddleware)
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('lg5_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle common error responses centrally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response } = error || {};
    const status = response ? response.status : null;
    const data = response ? response.data : null;

    // Normalize a client-friendly message from backend error payloads:
    // { success: false, message: "...", errors: [...] }
    error.clientMessage =
      (data && data.message) ||
      (status === 401 && 'Authentication failed. Please log in again.') ||
      (status === 403 && 'You are not authorized to perform this action.') ||
      (status === 404 && 'The requested record was not found.') ||
      (status === 409 && 'This action conflicts with the current record state.') ||
      (status === 500 && 'Backend server error. Please try again later.') ||
      (status === 0 && 'Unable to reach the backend. Is the server running?') ||
      'An unexpected error occurred.';

    error.clientStatus = status;

    // Expired or invalid token -> notify the app so the session can be cleared
    if (status === 401) {
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }

    return Promise.reject(error);
  }
);

export default api;
