import axios from 'axios';
import {
  User,
  Client,
  Task,
  TaskStatus,
  KpiMetrics,
  ComplianceMatrixResponse,
  TaskRemark,
  TaskDocument,
  TeamManagementResponse,
  ActivityLogItem,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: any) => void }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token!);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response &&
      error.response.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }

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
        const res = await axios.post(`${API_BASE}/auth/refresh`, { refresh_token: refreshToken });
        const { access_token, refresh_token: newRefreshToken, user } = res.data;
        localStorage.setItem('token', access_token);
        if (newRefreshToken) localStorage.setItem('refreshToken', newRefreshToken);
        if (user) localStorage.setItem('user', JSON.stringify(user));
        apiClient.defaults.headers.common.Authorization = `Bearer ${access_token}`;
        processQueue(null, access_token);
        originalRequest.headers.Authorization = `Bearer ${access_token}`;
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export interface OTPResponseData {
  identifier: string;
  message: string;
  expires_in_seconds: number;
  mock_otp?: string;
}

export interface AuditLogItem {
  id: string;
  user_id?: string | null;
  event_type: string;
  description: string;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
}

// Auth & Users
export const authApi = {
  registerPractice: async (data: {
    firm_name: string;
    full_name: string;
    email: string;
    password: string;
    phone?: string;
    city?: string;
    designation?: string;
  }) => {
    const res = await apiClient.post<{ access_token: string; refresh_token?: string; token_type: string; user: User }>('/auth/register', data);
    return res.data;
  },
  login: async (email: string, password: string) => {
    const res = await apiClient.post<{ access_token: string; refresh_token?: string; token_type: string; user: User }>('/auth/login', {
      email,
      password,
    });
    return res.data;
  },
  loginWithPhone: async (phone: string, password: string) => {
    const res = await apiClient.post<{ access_token: string; refresh_token?: string; token_type: string; user: User }>('/auth/login-phone', {
      phone,
      password,
    });
    return res.data;
  },
  requestOtp: async (identifier: string) => {
    const res = await apiClient.post<OTPResponseData>('/auth/otp/request', {
      identifier,
    });
    return res.data;
  },
  verifyOtp: async (identifier: string, otp: string) => {
    const res = await apiClient.post<{ access_token: string; refresh_token?: string; token_type: string; user: User }>('/auth/otp/verify', {
      identifier,
      otp,
    });
    return res.data;
  },
  requestPasswordResetOtp: async (identifier: string) => {
    const res = await apiClient.post<OTPResponseData>('/auth/forgot-password/request', {
      identifier,
    });
    return res.data;
  },
  resetPassword: async (identifier: string, otp: string, new_password: string) => {
    const res = await apiClient.post<{ status: string; message: string }>('/auth/forgot-password/reset', {
      identifier,
      otp,
      new_password,
    });
    return res.data;
  },
  sendEmailVerificationOtp: async () => {
    const res = await apiClient.post<OTPResponseData>('/auth/email/send-otp');
    return res.data;
  },
  verifyEmail: async (email: string, otp_or_token: string) => {
    const res = await apiClient.post<{ message: string; is_verified: boolean; user?: User }>('/auth/verify-email', {
      email,
      otp_or_token,
    });
    return res.data;
  },
  sendPhoneOtp: async (phone: string) => {
    const res = await apiClient.post<OTPResponseData>('/auth/phone/send-otp', { phone });
    return res.data;
  },
  verifyPhoneOtp: async (phone: string, otp: string) => {
    const res = await apiClient.post<{ status: string; message: string; user: User }>('/auth/phone/verify-otp', {
      phone,
      otp,
    });
    return res.data;
  },
  refreshToken: async (refreshToken: string) => {
    const res = await apiClient.post<{ access_token: string; refresh_token?: string; token_type: string; user: User }>('/auth/refresh', {
      refresh_token: refreshToken,
    });
    return res.data;
  },
  getMe: async () => {
    const res = await apiClient.get<User>('/auth/me');
    return res.data;
  },
  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (err) {
      console.warn('Logout notification error:', err);
    }
  },
  sendDeleteAccountOtp: async () => {
    const res = await apiClient.post<OTPResponseData>('/auth/delete-account/send-otp');
    return res.data;
  },
  verifyAndDeleteAccount: async (otp: string) => {
    const res = await apiClient.post<{ status: string; message: string; scheduled_permanent_delete_at: string }>(
      '/auth/delete-account/verify',
      { otp }
    );
    return res.data;
  },
  getAuditLogs: async () => {
    const res = await apiClient.get<AuditLogItem[]>('/auth/audit-logs');
    return res.data;
  },
  updateProfile: async (data: Partial<User>) => {
    const res = await apiClient.put<User>('/users/profile', data);
    return res.data;
  },
  uploadProfilePicture: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<User>('/users/profile-picture', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  changePassword: async (currentPassword: string, newPassword: string) => {
    const res = await apiClient.put<{ message: string }>('/users/password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
    return res.data;
  },
  getUsers: async () => {
    const res = await apiClient.get<User[]>('/users');
    return res.data;
  },
  getTeamStats: async () => {
    const res = await apiClient.get<TeamManagementResponse>('/users/team-stats');
    return res.data;
  },
  createTeamMember: async (data: {
    full_name: string;
    email: string;
    password: string;
    role: 'admin' | 'co_manager' | 'staff';
    phone?: string;
    city?: string;
    designation?: string;
    avatar_url?: string;
    bio?: string;
  }) => {
    const res = await apiClient.post<User>('/users', data);
    return res.data;
  },
  updateTeamMember: async (userId: string, data: {
    full_name?: string;
    email?: string;
    password?: string;
    role?: 'admin' | 'co_manager' | 'staff';
    is_active?: boolean;
    phone?: string;
    city?: string;
    designation?: string;
    avatar_url?: string;
    bio?: string;
  }) => {
    const res = await apiClient.put<User>(`/users/${userId}`, data);
    return res.data;
  },
  getUserTasks: async (userId: string) => {
    const res = await apiClient.get<Task[]>(`/users/${userId}/tasks`);
    return res.data;
  },
  getAuditTrail: async (params?: {
    user_id?: string;
    days?: number;
    start_date?: string;
    end_date?: string;
    category?: string;
    client_id?: string;
    search?: string;
    limit?: number;
  }) => {
    const res = await apiClient.get<ActivityLogItem[]>('/users/audit-trail', { params });
    return res.data;
  },
};

// Users alias export
export const usersApi = {
  uploadProfilePicture: authApi.uploadProfilePicture,
  updateProfile: authApi.updateProfile,
  changePassword: authApi.changePassword,
  getUsers: authApi.getUsers,
  getTeamStats: authApi.getTeamStats,
  createTeamMember: authApi.createTeamMember,
  updateTeamMember: authApi.updateTeamMember,
  getUserTasks: authApi.getUserTasks,
  getAuditTrail: authApi.getAuditTrail,
};

// Clients
export const clientsApi = {
  getClients: async (isActive?: boolean) => {
    const params = isActive !== undefined ? { is_active: isActive } : {};
    const res = await apiClient.get<Client[]>('/clients', { params });
    return res.data;
  },
  getClient: async (id: string) => {
    const res = await apiClient.get<Client>(`/clients/${id}`);
    return res.data;
  },
  getClientTasks: async (clientId: string) => {
    const res = await apiClient.get<Task[]>('/tasks', { params: { client_id: clientId } });
    return res.data;
  },
  createClient: async (data: Partial<Client>) => {
    const res = await apiClient.post<Client>('/clients', data);
    return res.data;
  },
  updateClient: async (id: string, data: Partial<Client>) => {
    const res = await apiClient.put<Client>(`/clients/${id}`, data);
    return res.data;
  },
  deleteClient: async (id: string) => {
    await apiClient.delete(`/clients/${id}`);
  },
};

// Tasks
export const tasksApi = {
  getTasks: async (params?: {
    category?: string;
    status?: string;
    priority?: string;
    client_id?: string;
    assigned_user_id?: string;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
    limit?: number;
    skip?: number;
  }) => {
    const res = await apiClient.get<Task[]>('/tasks', { params });
    return res.data;
  },
  getTask: async (id: string) => {
    const res = await apiClient.get<Task>(`/tasks/${id}`);
    return res.data;
  },
  createTask: async (data: Partial<Task>) => {
    const res = await apiClient.post<Task>('/tasks', data);
    return res.data;
  },
  updateTask: async (id: string, data: Partial<Task>) => {
    const res = await apiClient.put<Task>(`/tasks/${id}`, data);
    return res.data;
  },
  updateTaskStatus: async (id: string, status: TaskStatus, remark?: string) => {
    const res = await apiClient.patch<Task>(`/tasks/${id}/status`, { status, remark });
    return res.data;
  },
  addRemark: async (taskId: string, remark: string) => {
    const res = await apiClient.post<TaskRemark>(`/tasks/${taskId}/remarks`, { remark });
    return res.data;
  },
  addTaskRemark: async (taskId: string, remark: string) => {
    const res = await apiClient.post<TaskRemark>(`/tasks/${taskId}/remarks`, { remark });
    return res.data;
  },
  uploadDocument: async (taskId: string, fileOrMeta: File | { filename: string; file_size?: number; notes?: string }, notes?: string) => {
    if (fileOrMeta instanceof File) {
      const formData = new FormData();
      formData.append('file', fileOrMeta);
      if (notes) formData.append('notes', notes);
      const res = await apiClient.post<TaskDocument>(`/tasks/${taskId}/documents`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    } else {
      const formData = new FormData();
      formData.append('filename', fileOrMeta.filename);
      if (fileOrMeta.file_size) formData.append('file_size', String(fileOrMeta.file_size));
      if (notes || fileOrMeta.notes) formData.append('notes', notes || fileOrMeta.notes || '');
      const res = await apiClient.post<TaskDocument>(`/tasks/${taskId}/documents`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    }
  },
  getDocuments: async (taskId: string) => {
    const res = await apiClient.get<TaskDocument[]>(`/tasks/${taskId}/documents`);
    return res.data;
  },
  getDownloadDocumentUrl: (docId: string) => {
    const base = apiClient.defaults.baseURL || 'http://127.0.0.1:8000/api/v1';
    return `${base}/tasks/documents/${docId}/download`;
  },
  generateRecurring: async (filing_period: string) => {
    const res = await apiClient.post<{ message: string; created_count: number }>(
      '/tasks/generate-recurring',
      null,
      { params: { filing_period } }
    );
    return res.data;
  },
};

// Analytics
export const analyticsApi = {
  getKpis: async () => {
    const res = await apiClient.get<KpiMetrics>('/analytics/kpis');
    return res.data;
  },
  getComplianceMatrix: async (period?: string) => {
    const params = period ? { period } : {};
    const res = await apiClient.get<ComplianceMatrixResponse>('/analytics/compliance-matrix', { params });
    return res.data;
  },
};

// Practice Firms & Data Export
export const firmsApi = {
  getMyFirm: async () => {
    const res = await apiClient.get<{
      id: string;
      name: string;
      frn: string;
      address: string;
      email: string;
      phone: string;
      city: string;
      website: string;
      created_at?: string;
    }>('/firms/my-firm');
    return res.data;
  },
  updateMyFirm: async (data: {
    name?: string;
    frn?: string;
    address?: string;
    email?: string;
    phone?: string;
    city?: string;
    website?: string;
  }) => {
    const res = await apiClient.put<{
      message: string;
      firm: any;
    }>('/firms/my-firm', data);
    return res.data;
  },
  getMyFirmBackup: async () => {
    const res = await apiClient.get<any>('/firms/my-firm/backup');
    return res.data;
  },
};
