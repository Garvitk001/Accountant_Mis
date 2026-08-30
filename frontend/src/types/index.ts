export type UserRole = 'admin' | 'co_manager' | 'staff';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending_documents' | 'in_progress' | 'review' | 'filed_done';
export type ComplianceCategory =
  | 'GST'
  | 'ITR'
  | 'TDS'
  | 'ROC'
  | 'BOOKKEEPING'
  | 'AUDIT'
  | 'PAYROLL'
  | 'INTERNAL_AUDIT'
  | 'ADVISORY'
  | 'CUSTOMS_FEMA'
  | 'TRANSFER_PRICING'
  | 'MSME_BANKING'
  | 'OTHER';

export type RecurrenceFrequency = 'monthly' | 'quarterly' | 'yearly';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  is_email_verified?: boolean;
  is_phone_verified?: boolean;
  phone?: string | null;
  city?: string | null;
  designation?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
  created_at: string;
}

export interface Client {
  id: string;
  business_name: string;
  trade_name?: string | null;
  gstin?: string | null;
  pan?: string | null;
  contact_person?: string | null;
  phone?: string | null;
  email?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskRemark {
  id: string;
  task_id: string;
  user_id: string;
  remark: string;
  created_at: string;
  user?: User;
}

export interface TaskDocument {
  id: string;
  task_id: string;
  uploaded_by_id?: string | null;
  filename: string;
  file_size: number;
  file_size_formatted: string;
  content_type: string;
  notes?: string | null;
  created_at: string;
  uploaded_by?: User | null;
}

export interface Task {
  id: string;
  client_id: string;
  assigned_user_id?: string | null;
  title: string;
  category: ComplianceCategory;
  priority: TaskPriority;
  status: TaskStatus;
  received_date?: string | null;
  due_date: string;
  filing_period?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  client?: Client;
  assigned_user?: User;
  remarks?: TaskRemark[];
  remarks_count?: number;
  documents?: TaskDocument[];
  documents_count?: number;
}

export interface TeamPerformanceItem {
  id: string;
  full_name: string;
  role: string;
  designation?: string | null;
  avatar_url?: string | null;
  assigned_count: number;
  completed_count: number;
  in_progress_count: number;
  in_review_count: number;
  completion_rate_percent: number;
}

export interface KpiMetrics {
  active_clients: number;
  due_today: number;
  overdue_filings: number;
  completed_this_month: number;
  completed_this_quarter: number;
  completed_this_year: number;
  in_progress_count: number;
  in_review_count: number;
  category_breakdown: Record<string, number>;
  priority_breakdown: Record<string, number>;
  team_performance: TeamPerformanceItem[];
}

export interface ComplianceCell {
  task_id?: string | null;
  category: ComplianceCategory;
  filing_period: string;
  status?: TaskStatus | null;
  due_date?: string | null;
  is_overdue: boolean;
}

export interface ComplianceMatrixRow {
  client_id: string;
  client_name: string;
  gstin?: string | null;
  pan?: string | null;
  cells: Record<string, ComplianceCell | null>;
}

export interface ComplianceMatrixResponse {
  periods: string[];
  categories: string[];
  rows: ComplianceMatrixRow[];
}

export interface TeamMemberStats {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  phone?: string | null;
  city?: string | null;
  designation?: string | null;
  avatar_url?: string | null;
  assigned_tasks_count: number;
  in_progress_count: number;
  review_count: number;
  completed_count: number;
}

export interface ActivityLogItem {
  id: string;
  timestamp: string;
  user_id: string;
  user_name: string;
  user_role: string;
  user_avatar?: string | null;
  task_id: string;
  task_title: string;
  client_name: string;
  action_type: string;
  description: string;
}

export interface TeamManagementResponse {
  members: TeamMemberStats[];
  recent_activities: ActivityLogItem[];
}
