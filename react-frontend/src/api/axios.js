import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api/v1';

const api = axios.create({
  baseURL:         BASE_URL,
  headers:         { 'Content-Type': 'application/json' },
  withCredentials: true, // send httpOnly refresh-token cookie on every request
});

// In-memory access token — never written to localStorage or sessionStorage.
// Survives navigation within the SPA; lost on hard refresh (restored via
// POST /auth/refresh which reads the httpOnly cookie automatically on mount).
let _accessToken = null;

export const setAccessToken = (token) => { _accessToken = token; };
export const getAccessToken = () => _accessToken;

// Attach access token to every outbound request
api.interceptors.request.use((config) => {
  if (_accessToken) config.headers.Authorization = `Bearer ${_accessToken}`;
  return config;
});

// Refresh token queue — prevents multiple concurrent refresh calls when several
// requests fail with 401 at the same time.
let isRefreshing = false;
let refreshQueue = [];

const processQueue = (error, token = null) => {
  refreshQueue.forEach(({ resolve, reject }) =>
    error ? reject(error) : resolve(token)
  );
  refreshQueue = [];
};

// Only redirect to login if the user was previously authenticated.
// Guest users browsing public pages must not be force-redirected.
const clearAuth = () => {
  const wasAuthenticated = !!_accessToken;
  _accessToken = null;
  delete api.defaults.headers.common.Authorization;
  if (wasAuthenticated) window.location.href = '/login';
};

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;

    // Never try to refresh for auth endpoints — they handle their own 401s
    const isAuthRoute = ['/auth/login', '/auth/refresh', '/auth/register', '/auth/logout']
      .some(p => original.url?.includes(p));

    if (err.response?.status === 401 && !original._retry && !isAuthRoute) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }

      original._retry = true;
      isRefreshing    = true;

      try {
        // Use raw axios (not the api instance) so this call bypasses the response
        // interceptor and cannot trigger another refresh loop on failure.
        // Use api.defaults.baseURL so the correct URL is used in production too.
        const { data } = await axios.post(
          `${BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        setAccessToken(data.token);
        api.defaults.headers.common.Authorization = `Bearer ${data.token}`;
        processQueue(null, data.token);
        original.headers.Authorization = `Bearer ${data.token}`;
        return api(original);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        clearAuth();
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(err);
  }
);

export default api;
