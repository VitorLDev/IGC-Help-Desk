import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type {
  AuthTokens,
  ExecutiveDashboardMetrics,
  LoginCredentials,
  SlaDashboardMetrics,
} from '../types';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 30000,
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: Error) => void;
}> = [];

const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else if (token) {
      resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const accessToken = localStorage.getItem('accessToken');
    if (accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${token}`;
          }
          return api(originalRequest);
        }).catch((err) => {
          return Promise.reject(err);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const response = await axios.post(`${API_URL}/auth/refresh`, {}, {
          withCredentials: true,
        });

        const { accessToken } = response.data;
        localStorage.setItem('accessToken', accessToken);

        processQueue(null, accessToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError as Error, null);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export const authApi = {
  login: (credentials: LoginCredentials) => api.post<{ user: any; accessToken: string }>('/auth/login', credentials),
  entraStatus: () => api.get<{ enabled: boolean }>('/auth/entra/status'),
  entraSession: () => api.post<{ user: any; accessToken: string }>('/auth/entra/session'),
  me: () => api.get('/auth/me'),
  refresh: () => api.post('/auth/refresh'),
  logout: () => api.post('/auth/logout'),
  changePassword: (data: { currentPassword: string; newPassword: string }) => api.post('/auth/change-password', data),
};

export const ticketApi = {
  list: (params?: Record<string, any>) => api.get('/tickets', { params }),
  get: (id: string) => api.get(`/tickets/${id}`),
  create: (data: any) => api.post('/tickets', data),
  update: (id: string, data: any) => api.patch(`/tickets/${id}`, data),
  addMessage: (id: string, data: { content: string; type: string }) => api.post(`/tickets/${id}/messages`, data),
  uploadAttachment: (id: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/tickets/${id}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  downloadAttachment: (id: string, attachmentId: string) =>
    api.get(`/tickets/${id}/attachments/${attachmentId}`, { responseType: 'blob' }),
  delete: (id: string) => api.delete(`/tickets/${id}`),
  assume: (id: string) => api.post(`/tickets/${id}/assume`),
  reopen: (id: string) => api.post(`/tickets/${id}/reopen`),
  submitSatisfaction: (id: string, data: { rating: number; nps: number; comment?: string }) =>
    api.post(`/tickets/${id}/satisfaction`, data),
  dashboard: () => api.get('/tickets/dashboard'),
  stats: (params?: Record<string, any>) => api.get('/tickets/stats', { params }),
};

export const userApi = {
  list: (params?: Record<string, any>) => api.get('/users', { params }),
  get: (id: string) => api.get(`/users/${id}`),
  create: (data: any) => api.post('/users', data),
  update: (id: string, data: any) => api.patch(`/users/${id}`, data),
  delete: (id: string) => api.delete(`/users/${id}`),
};

export const categoryApi = {
  list: (params?: { includeInactive?: boolean }) => api.get('/categories', { params }),
  get: (id: string) => api.get(`/categories/${id}`),
  create: (data: any) => api.post('/categories', data),
  update: (id: string, data: any) => api.patch(`/categories/${id}`, data),
  delete: (id: string) => api.delete(`/categories/${id}`),
  listSubcategories: (categoryId: string, params?: { includeInactive?: boolean }) =>
    api.get(`/categories/${categoryId}/subcategories`, { params }),
  createSubcategory: (categoryId: string, data: any) => api.post(`/categories/${categoryId}/subcategories`, data),
  updateSubcategory: (id: string, data: any) => api.patch(`/categories/subcategories/${id}`, data),
  deleteSubcategory: (id: string) => api.delete(`/categories/subcategories/${id}`),
};

export const departmentApi = {
  list: (params?: { includeInactive?: boolean }) => api.get('/departments', { params }),
  get: (id: string) => api.get(`/departments/${id}`),
  create: (data: any) => api.post('/departments', data),
  update: (id: string, data: any) => api.patch(`/departments/${id}`, data),
  delete: (id: string) => api.delete(`/departments/${id}`),
};

export const settingsApi = {
  getAll: () => api.get('/settings'),
  get: (key: string) => api.get(`/settings/${key}`),
  update: (key: string, value: any) => api.patch(`/settings/${key}`, { value }),
  delete: (key: string) => api.delete(`/settings/${key}`),
  initializeDefaults: () => api.post('/settings/initialize'),
};

export const rbacApi = {
  listRoles: () => api.get('/rbac/roles'),
  getRole: (id: string) => api.get(`/rbac/roles/${id}`),
  createRole: (data: any) => api.post('/rbac/roles', data),
  updateRole: (id: string, data: any) => api.patch(`/rbac/roles/${id}`, data),
  deleteRole: (id: string) => api.delete(`/rbac/roles/${id}`),
  listPermissions: () => api.get('/rbac/permissions'),
  initialize: () => api.post('/rbac/initialize'),
};

export const notificationApi = {
  list: (params?: { isRead?: boolean; page?: number; limit?: number }) => api.get('/notifications', { params }),
  markAsRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.post('/notifications/read-all'),
};

export const auditApi = {
  list: (params?: Record<string, any>) => api.get('/audit', { params }),
};

export const reportApi = {
  executive: (params?: { from?: string; to?: string }) =>
    api.get<ExecutiveDashboardMetrics>('/reports/executive', { params }),
};

export const slaApi = {
  dashboard: (params?: { from?: string; to?: string }) =>
    api.get<SlaDashboardMetrics>('/sla/dashboard', { params }),
  policies: () => api.get('/sla/policies'),
  updatePolicy: (id: string, data: { targets: Array<{ priority: string; responseMinutes: number; resolutionMinutes: number }>; pauseStatuses: string[] }) =>
    api.put(`/sla/policies/${id}`, data),
};

export const setAuthTokens = (tokens: AuthTokens) => {
  localStorage.setItem('accessToken', tokens.accessToken);
  localStorage.setItem('refreshToken', tokens.refreshToken);
};

export const clearAuthTokens = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
};

export const getAccessToken = () => localStorage.getItem('accessToken');
export const getRefreshToken = () => localStorage.getItem('refreshToken');