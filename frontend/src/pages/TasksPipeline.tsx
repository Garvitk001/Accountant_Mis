import React, { useState, useEffect } from 'react';
import {
  KanbanSquare,
  Table as TableIcon,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { KanbanBoard } from '../components/tasks/KanbanBoard';
import { TaskTable } from '../components/tasks/TaskTable';
import { Task, TaskStatus, User, Client } from '../types';
import { tasksApi, authApi, clientsApi } from '../services/api';
import { PermissionGuardrailModal } from '../components/common/PermissionGuardrailModal';

interface Props {
  onOpenNewTask: () => void;
  onOpenRemarks: (task: Task) => void;
  onEditTask: (task: Task) => void;
  searchQuery: string;
}

export const TasksPipeline: React.FC<Props> = ({
  onOpenNewTask,
  onOpenRemarks,
  onEditTask,
  searchQuery,
}) => {
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGuardrailModalOpen, setIsGuardrailModalOpen] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('due_date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const fetchTasks = async () => {
    setIsLoading(true);
    try {
      const params: any = {
        sort_by: sortBy,
        sort_order: sortOrder,
        limit: 300,
      };
      if (statusFilter) params.status = statusFilter;
      if (categoryFilter) params.category = categoryFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (assigneeFilter) params.assigned_user_id = assigneeFilter;
      if (searchQuery) params.search = searchQuery;

      const [tasksRes, usersRes, clientsRes] = await Promise.all([
        tasksApi.getTasks(params),
        authApi.getUsers(),
        clientsApi.getClients(),
      ]);

      setTasks(tasksRes);
      setUsers(usersRes);
      setClients(clientsRes);
    } catch (err) {
      console.error('Failed to load tasks:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [statusFilter, categoryFilter, priorityFilter, assigneeFilter, sortBy, sortOrder, searchQuery]);

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    try {
      await tasksApi.updateTaskStatus(taskId, newStatus, `Stage updated to ${newStatus}`);
      fetchTasks();
    } catch (err: any) {
      if (err.response?.status === 403) {
        setIsGuardrailModalOpen(true);
      }
      fetchTasks();
    }
  };

  const handleSortChange = (col: string) => {
    if (sortBy === col) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(col);
      setSortOrder('asc');
    }
  };

  return (
    <>
      <PermissionGuardrailModal
        isOpen={isGuardrailModalOpen}
        onClose={() => setIsGuardrailModalOpen(false)}
      />

      <div className="space-y-4 flex flex-col h-[calc(100vh-6.5rem)] w-full">
      {/* Top Filter & Toolbar Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-4 flex-wrap">
        {/* Left: View Mode Toggle & Title */}
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('kanban')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'kanban'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KanbanSquare className="w-4 h-4 text-brand-600" />
              <span>Kanban Board</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TableIcon className="w-4 h-4 text-brand-600" />
              <span>Dense Table</span>
            </button>
          </div>

          <span className="text-xs text-slate-500 font-bold hidden sm:inline">
            Total: <strong className="text-slate-900 font-mono text-sm">{tasks.length}</strong> tasks
          </span>
        </div>

        {/* Right: Dropdown Filters */}
        <div className="flex items-center gap-2.5 flex-wrap text-xs">
          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-brand-500 font-medium"
          >
            <option value="">All Categories</option>
            <option value="GST">GST</option>
            <option value="ITR">ITR / Tax</option>
            <option value="TDS">TDS</option>
            <option value="ROC">ROC</option>
            <option value="BOOKKEEPING">Bookkeeping</option>
            <option value="AUDIT">Tax Audit</option>
            <option value="PAYROLL">Payroll & PF/ESIC</option>
            <option value="INTERNAL_AUDIT">Internal Audit</option>
            <option value="ADVISORY">Tax Advisory</option>
            <option value="CUSTOMS_FEMA">Customs & FEMA</option>
            <option value="TRANSFER_PRICING">Transfer Pricing</option>
            <option value="MSME_BANKING">MSME & Banking</option>
            <option value="OTHER">General / Other</option>
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-brand-500 font-medium"
          >
            <option value="">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {/* Assignee Filter */}
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-brand-500 font-medium"
          >
            <option value="">All Staff Members</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name}
              </option>
            ))}
          </select>

          {/* Status Filter (Active in Table mode) */}
          {viewMode === 'table' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-brand-500 font-medium"
            >
              <option value="">All Stages</option>
              <option value="pending_documents">Pending Docs</option>
              <option value="in_progress">In Progress</option>
              <option value="review">Review</option>
              <option value="filed_done">Filed / Done</option>
            </select>
          )}

          <button
            onClick={fetchTasks}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
            title="Refresh Pipeline"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={onOpenNewTask}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden">
        {isLoading && tasks.length === 0 ? (
          <div className="py-24 text-center">
            <div className="inline-block w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mb-2" />
            <p className="text-sm text-slate-600 font-semibold">Loading compliance pipeline...</p>
          </div>
        ) : viewMode === 'kanban' ? (
          <KanbanBoard
            tasks={tasks}
            onStatusChange={handleStatusChange}
            onOpenRemarks={onOpenRemarks}
            onEditTask={onEditTask}
          />
        ) : (
          <TaskTable
            tasks={tasks}
            onStatusChange={handleStatusChange}
            onOpenRemarks={onOpenRemarks}
            onEditTask={onEditTask}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSortChange={handleSortChange}
          />
        )}
      </div>
    </div>
  </>
);
};
