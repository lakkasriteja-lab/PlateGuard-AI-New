import axios from 'axios';

/**
 * Central Axios HTTP Client for PlateGuard AI
 * Includes automatic JWT token injection, organization tenant headers, and standardized error normalization.
 */
const getBaseUrl = () => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) {
      return import.meta.env.VITE_API_URL;
    }
  } catch {
    // fallback
  }
  return 'http://localhost:8000/api/v1';
};

export const apiClient = axios.create({
  baseURL: getBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT Token & Active Organization Scope
apiClient.interceptors.request.use(
  (config) => {
    if (typeof localStorage !== 'undefined') {
      const token = localStorage.getItem('plateguard_token');
      const userStr = localStorage.getItem('plateguard_user');

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          if (user?.orgId) {
            config.headers['X-Organization-ID'] = user.orgId;
          }
        } catch {
          // Ignore parse error
        }
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Standardized Error Extraction
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const customError = {
      message: error.response?.data?.detail || error.response?.data?.message || error.message || 'An unexpected error occurred',
      status: error.response?.status || 500,
      data: error.response?.data,
    };

    if (error.response?.status === 401) {
      // Handle unauthorized session expiration if necessary
      console.warn('PlateGuard Auth: Session expired or unauthorized');
    }

    return Promise.reject(customError);
  }
);

export default apiClient;
