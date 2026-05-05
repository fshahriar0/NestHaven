import axios from 'axios';

const api = axios.create({
  baseURL:         import.meta.env.VITE_API_URL ?? '/api/v1',
  headers:         { 'Content-Type': 'application/json' },
  withCredentials: true, // send httpOnly refresh-token cookie on every request
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nhToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Refresh token queue — prevents multiple concurrent refresh calls
let isRefreshing = false;
let refreshQueue = [];

const processQueue = (error, token = null) => {
  refreshQueue.forEach(({ resolve, reject }) =>
    error ? reject(error) : resolve(token)
  );
  refreshQueue = [];
};

const clearAuth = () => {
  localStorage.removeItem('nhToken');
  localStorage.removeItem('nhUser');
  window.location.href = '/login';
};

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;

    if (err.response?.status === 401 && !original._retry) {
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
        // Cookie is sent automatically via withCredentials — no body needed
        const { data } = await axios.post(
          '/api/v1/auth/refresh',
          {},
          { withCredentials: true }
        );
        localStorage.setItem('nhToken', data.token);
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
