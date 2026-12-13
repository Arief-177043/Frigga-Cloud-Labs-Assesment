import axios from 'axios';

export const TOKEN_KEY = 'jt_token';

const api = axios.create({ baseURL: '/api' });

// Attach the JWT to every request if we have one.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Let the auth context react when the server says our session is invalid.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/login') || error.config?.url?.startsWith('/auth/register');
    if (error.response?.status === 401 && !isAuthCall) onUnauthorized();
    return Promise.reject(error);
  }
);

// Turn any axios error into { message, fieldErrors } the UI can show directly.
export function parseError(error) {
  if (!error.response) {
    return { message: 'Cannot reach the server. Check your connection and try again.', fieldErrors: {} };
  }
  const { message, errors } = error.response.data || {};
  const fieldErrors = {};
  (errors || []).forEach((e) => { if (!fieldErrors[e.field]) fieldErrors[e.field] = e.message; });
  return { message: message || 'Something went wrong. Please try again.', fieldErrors };
}

export default api;
