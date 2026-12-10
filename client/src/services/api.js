import axios from 'axios';

export const getApiBaseUrl = () => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) {
      return import.meta.env.VITE_API_URL;
    }
  } catch {
    // fallback
  }
  return 'http://127.0.0.1:8000/api/v1';
};

export const getServerRootUrl = () => {
  const apiUrl = getApiBaseUrl();
  return apiUrl.replace(/\/api\/v1\/?$/, '');
};

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    if (typeof localStorage !== 'undefined') {
      const token = localStorage.getItem('plateguard_token');
      const orgStr = localStorage.getItem('plateguard_org');
      const userStr = localStorage.getItem('plateguard_user');

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      let activeOrgId = null;
      if (orgStr) {
        try {
          activeOrgId = JSON.parse(orgStr)?.id;
        } catch {
          // ignore
        }
      }
      if (!activeOrgId && userStr) {
        try {
          const parsedUser = JSON.parse(userStr);
          activeOrgId = parsedUser?.organization_id || parsedUser?.orgId;
        } catch {
          // ignore
        }
      }
      if (activeOrgId) {
        config.headers['X-Organization-ID'] = activeOrgId;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const customError = {
      message:
        error.response?.data?.detail ||
        error.response?.data?.message ||
        error.message ||
        'An unexpected network error occurred.',
      status: error.response?.status || 500,
      data: error.response?.data,
    };

    if (error.response?.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('plateguard:unauthorized'));
    }

    return Promise.reject(customError);
  }
);

export default apiClient;
