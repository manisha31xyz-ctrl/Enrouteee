import axios from 'axios';
import { tokenStorage } from '../utils/tokenStorage';
import { ENDPOINTS } from './endpoints';

// TODO [SPRING BOOT]: Configure CORS globally in Spring Boot (WebMvcConfigurer or SecurityFilterChain CorsConfigurationSource) to allow http://localhost:5173 with Authorization header and credentials | OPTIONS /* | request: Origin, Access-Control-Request-Method, Access-Control-Request-Headers | response: Access-Control-Allow-Origin, Access-Control-Allow-Methods, Access-Control-Allow-Headers

// TODO [SPRING BOOT]: Return consistent validation & exception JSON format via @RestControllerAdvice ({ status, message, errors: { field: errorMessage } }) | ALL /api/* | request: any | response: { status, message, errors }

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request interceptor: attach JWT Bearer token
apiClient.interceptors.request.use(
  (config) => {
    // TODO [SPRING BOOT]: Validate JWT Bearer token in Spring Security OncePerRequestFilter on protected endpoints | ALL /api/* | request: Header Authorization: Bearer <token> | response: SecurityContext authentication or 401
    const token = tokenStorage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response interceptor: handle 401 Unauthorized (refresh token attempt or logout redirect)
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      // Avoid infinite loop if login or refresh endpoint itself returned 401
      const isAuthEndpoint =
        originalRequest.url?.includes(ENDPOINTS.AUTH.LOGIN) ||
        originalRequest.url?.includes(ENDPOINTS.AUTH.REFRESH);

      if (isAuthEndpoint) {
        return Promise.reject(error);
      }

      const refreshToken = tokenStorage.getRefreshToken();

      if (refreshToken) {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((token) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return apiClient(originalRequest);
            })
            .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          // TODO [SPRING BOOT]: Implement JWT refresh token rotation endpoint | POST /api/auth/refresh | request: { refreshToken } | response: { token, refreshToken }
          const response = await axios.post(`${baseURL}${ENDPOINTS.AUTH.REFRESH}`, {
            refreshToken,
          });
          const { token, refreshToken: newRefreshToken } = response.data;
          tokenStorage.setToken(token);
          if (newRefreshToken) {
            tokenStorage.setRefreshToken(newRefreshToken);
          }
          apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
          processQueue(null, token);
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return apiClient(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError, null);
          tokenStorage.clearSession();
          window.dispatchEvent(new CustomEvent('enroute:unauthorized'));
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      // No refresh token available: clear session and redirect to /login
      tokenStorage.clearSession();
      window.dispatchEvent(new CustomEvent('enroute:unauthorized'));
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
