import { apiClient } from './api';

export interface SystemMetrics {
  system: {
    platform: string;
    python_version: string;
    sqlite_version: string;
    server_uptime: string;
    uptime_seconds: number;
    cpu_percent: number;
    memory: {
      total: string;
      used: string;
      available: string;
      percent: number;
    };
    disk: {
      total: string;
      used: string;
      free: string;
      percent: number;
    };
    status: string;
  };
  database: {
    engine: string;
    file_size: string;
    size_bytes: number;
    integrity_check: string;
    pool_status: string;
    tables: {
      firms: number;
      users: number;
      users_admins: number;
      users_staff: number;
      clients: number;
      clients_active: number;
      tasks: number;
      tasks_filed_done: number;
      tasks_in_progress: number;
      tasks_under_review: number;
      tasks_pending_docs: number;
      task_remarks: number;
      audit_logs: number;
      compliance_templates: number;
      tasks_by_category: Record<string, number>;
    };
  };
}

export interface DevLogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
  name: string;
  module: string;
  filename: string;
  lineno: number;
  funcName: string;
  message: string;
  stack_trace?: string | null;
}

export interface DevLogsResponse {
  count: number;
  filter_level: string;
  search_term?: string | null;
  logs: DevLogEntry[];
}

export interface DevSessionsResponse {
  active_users: Array<{
    id: string;
    full_name: string;
    email: string;
    role: string;
    phone?: string | null;
    city?: string | null;
    designation?: string | null;
    is_active: boolean;
    created_at?: string | null;
    firm_id?: string | null;
  }>;
  login_activity: Array<{
    id: string;
    timestamp: string;
    user_id?: string | null;
    action: string;
    description: string;
    ip_address: string;
    user_agent: string;
  }>;
  security_events: Array<{
    id: string;
    type: string;
    level: string;
    message: string;
    timestamp: string;
  }>;
}

export interface IntegrityScanResponse {
  status: 'healthy' | 'issues_detected';
  scanned_at: string;
  total_anomalies: number;
  sqlite_pragmas: string;
  anomalies: Array<{
    type: string;
    severity: string;
    count: number;
    description: string;
    task_ids?: string[];
    remark_ids?: string[];
    client_ids?: string[];
  }>;
  summary: string;
}

export interface BackupItem {
  filename: string;
  size_bytes: number;
  size_formatted: string;
  created_at: string;
  is_compressed: boolean;
}

export interface BackupCatalogResponse {
  backups: BackupItem[];
  automated_config: {
    schedule: string;
    retention_policy: string;
    total_backups_stored: number;
    last_backup?: BackupItem | null;
    supported_destinations: string[];
    google_drive_script_ready: boolean;
    cloud_sync_command: string;
  };
}

export interface EngineStatusResponse {
  status: string;
  active_templates_count: number;
  enrolled_clients_count: number;
  templates: Array<{
    id: number;
    name: string;
    category: string;
    frequency: string;
    due_day: number;
    applicable_months: number[];
  }>;
  supported_frequencies: string[];
  next_scheduled_run: string;
}

export interface LoginLogEntry {
  id: string;
  user_id?: string | null;
  user_name: string;
  user_email: string;
  user_role: string;
  firm_id?: string | null;
  firm_name: string;
  event_type: string;
  description: string;
  ip_address: string;
  user_agent: string;
  timestamp: string;
}

export interface LoginLogsResponse {
  metrics: {
    total_logins: number;
    total_logouts: number;
    total_failed: number;
    total_records: number;
  };
  firms: Array<{ id: string; name: string }>;
  logs: LoginLogEntry[];
}

export const devApi = {
  getMetrics: async (): Promise<SystemMetrics> => {
    const res = await apiClient.get<SystemMetrics>('/dev/metrics');
    return res.data;
  },
  getLoginLogs: async (params?: {
    firm_id?: string;
    role?: string;
    event_category?: string;
    search?: string;
    limit?: number;
  }): Promise<LoginLogsResponse> => {
    const res = await apiClient.get<LoginLogsResponse>('/dev/login-logs', { params });
    return res.data;
  },
  getLogs: async (level = 'ALL', search?: string, limit = 150): Promise<DevLogsResponse> => {
    const res = await apiClient.get<DevLogsResponse>('/dev/logs', {
      params: { level, search, limit },
    });
    return res.data;
  },
  getSessionsAndSecurity: async (): Promise<DevSessionsResponse> => {
    const res = await apiClient.get<DevSessionsResponse>('/dev/sessions-and-security');
    return res.data;
  },
  runIntegrityScan: async (): Promise<IntegrityScanResponse> => {
    const res = await apiClient.get<IntegrityScanResponse>('/dev/integrity-scan');
    return res.data;
  },
  repairIntegrity: async (): Promise<{ status: string; records_repaired: number; message: string }> => {
    const res = await apiClient.post('/dev/integrity-repair');
    return res.data;
  },
  createBackup: async (tag = 'manual_dev'): Promise<any> => {
    const res = await apiClient.post('/dev/backups/create', null, {
      params: { tag },
    });
    return res.data;
  },
  getBackups: async (): Promise<BackupCatalogResponse> => {
    const res = await apiClient.get<BackupCatalogResponse>('/dev/backups');
    return res.data;
  },
  getDownloadBackupUrl: (filename: string): string => {
    const base = apiClient.defaults.baseURL || 'http://127.0.0.1:8000/api/v1';
    return `${base}/dev/backups/${encodeURIComponent(filename)}/download`;
  },
  getEngineStatus: async (): Promise<EngineStatusResponse> => {
    const res = await apiClient.get<EngineStatusResponse>('/dev/engine-status');
    return res.data;
  },
  triggerEngine: async (period = '2026-08'): Promise<any> => {
    const res = await apiClient.post('/dev/engine-trigger', null, {
      params: { period },
    });
    return res.data;
  },
  getFirmsAndAdmins: async (): Promise<any[]> => {
    const res = await apiClient.get<any[]>('/dev/firms-and-admins');
    return res.data;
  },
};
