import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3005/api',
  withCredentials: true,
});

// ── Response data unwrapper ──
api.interceptors.response.use((response) => {
  if (
    response.data &&
    typeof response.data === 'object' &&
    response.data.success === true &&
    'data' in response.data &&
    !('meta' in response.data)
  ) {
    response.data = response.data.data;
  }
  return response;
});

// ── Automatic token refresh on 401 ──
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

function processQueue(error: unknown) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(undefined);
    }
  });
  failedQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Skip refresh for:
    // - Non-401 errors
    // - Requests explicitly marked to skip refresh (e.g. /auth/me init check)
    // - The refresh endpoint itself (avoid infinite loop)
    // - Requests that have already been retried
    if (
      error.response?.status !== 401 ||
      originalRequest._skipRefresh ||
      originalRequest.url?.includes('/auth/refresh') ||
      originalRequest.url?.includes('/auth/login') ||
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    // If already refreshing, queue this request
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then(() => api(originalRequest))
        .catch((err) => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // The refresh token is in an httpOnly cookie — browser sends it automatically
      await api.post('/auth/refresh');
      processQueue(null);
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError);

      // Refresh failed — session is dead.
      // Clear auth state by dispatching a custom event.
      // useAuth listens for this and sets isAuthenticated = false,
      // which causes ProtectedRoute to redirect to /login.
      window.dispatchEvent(new Event('auth:logout'));

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default api;
