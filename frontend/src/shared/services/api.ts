import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3005/api',
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
});

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

// ── CSRF double-submit: echo the XSRF-TOKEN cookie as X-XSRF-TOKEN header
// on every mutating request. Explicit (does not rely on axios internals),
// matching what Backend csrfMiddleware enforces on cookie-authenticated POSTs.
api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    const token = readCookie('XSRF-TOKEN');
    if (token) {
      const headers = config.headers as unknown as {
        set?: (name: string, value: string) => void;
        [key: string]: unknown;
      };
      if (headers && typeof headers.set === 'function') {
        headers.set('X-XSRF-TOKEN', token);
      } else if (headers) {
        headers['X-XSRF-TOKEN'] = token;
      }
    }
  }
  return config;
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

    // A 403 + CSRF_ERROR means the session is valid but the XSRF-TOKEN
    // cookie/header pair is missing or stale (e.g. session created before
    // the cookie existed, or cookie cleared). POST /auth/refresh carries no
    // CSRF gate and re-issues accessToken + XSRF-TOKEN cookies, so the same
    // single-flight refresh flow heals it — then the original request is
    // retried once with the fresh header (attached by the interceptor above).
    const isCsrfError =
      error.response?.status === 403 &&
      error.response?.data?.error?.code === 'CSRF_ERROR';

    // Skip refresh for:
    // - Errors that are neither 401 nor CSRF healing candidates
    // - Requests explicitly marked to skip refresh (e.g. /auth/me init check)
    // - The refresh endpoint itself (avoid infinite loop)
    // - Requests that have already been retried
    if (
      (error.response?.status !== 401 && !isCsrfError) ||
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
