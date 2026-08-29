import React, { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  Calendar,
  Eye,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  Building2,
  MessageSquare,
  AlertTriangle,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { CategoryBadge } from '../components/common/CategoryBadge';
import { PriorityBadge } from '../components/common/PriorityBadge';
import { Task, TaskStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { tasksApi } from '../services/api';
import { isPast, parseISO, isToday } from 'date-fns';
import { PermissionGuardrailModal } from '../components/common/PermissionGuardrailModal';

interface Props {
  onNavigateToTasks: () => void;
  onOpenRemarks: (task: Task) => void;
  onOpenNewTask: () => void;
}

export const AssociateDashboard: React.FC<Props> = ({
  onNavigateToTasks,
  onOpenRemarks,
  onOpenNewTask,
}) => {
  const { user } = useAuth();
  const [myTasks, setMyTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGuardrailModalOpen, setIsGuardrailModalOpen] = useState(false);

  const fetchMyTasks = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const data = await tasksApi.getTasks({
        assigned_user_id: user.id,
        limit: 150,
      });
      setMyTasks(data);
    } catch (err) {
      console.error('Failed to load associate tasks:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMyTasks();
  }, [user]);

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    try {
      await tasksApi.updateTaskStatus(
        taskId,
        newStatus,
        `Status updated by Associate ${user?.full_name}`
      );
      fetchMyTasks();
    } catch (err: any) {
      if (err.response?.status === 403) {
        setIsGuardrailModalOpen(true);
      }
      fetchMyTasks();
    }
  };

  const dueTodayCount = myTasks.filter(
    (t) => t.status !== 'filed_done' && isToday(parseISO(t.due_date))
  ).length;

  const overdueCount = myTasks.filter(
    (t) => t.status !== 'filed_done' && isPast(parseISO(t.due_date)) && !isToday(parseISO(t.due_date))
  ).length;

  const inReviewCount = myTasks.filter((t) => t.status === 'review').length;
  const inProgressCount = myTasks.filter((t) => t.status === 'in_progress').length;
  const completedCount = myTasks.filter((t) => t.status === 'filed_done').length;

  const urgentMyTasks = myTasks.filter(
    (t) => t.status !== 'filed_done'
  ).slice(0, 8);

  return (
    <>
      <PermissionGuardrailModal
        isOpen={isGuardrailModalOpen}
        onClose={() => setIsGuardrailModalOpen(false)}
      />

      <div className="space-y-6 w-full">
      {/* Associate Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-7 rounded-3xl border border-slate-800 flex items-center justify-between gap-6 flex-wrap shadow-md">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-blue-500/20 border border-blue-400/40 shrink-0 overflow-hidden">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.full_name} className="w-full h-full object-cover" />
            ) : (
              user?.full_name?.charAt(0) || 'A'
            )}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-2xl font-black tracking-tight">
                Welcome back, {user?.full_name}
              </h2>
              <span className="text-xs font-mono font-bold px-3 py-0.5 rounded-full bg-blue-500/30 text-blue-200 border border-blue-400/40">
                {user?.designation || 'Tax Associate'}
              </span>
            </div>
            <p className="text-sm text-slate-300 font-medium mt-1">
              Location: <strong className="text-white">{user?.city || 'Practice HQ'}</strong> • Focus on preparing filings and submitting for Practice Lead verification & sign-off.
            </p>
          </div>
        </div>

        <button
          onClick={onOpenNewTask}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-lg shadow-brand-600/30 transition-all"
        >
          <Sparkles className="w-4 h-4" />
          <span>New Compliance Task</span>
        </button>
      </div>

      {/* 4 Associate KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="My Assigned Tasks"
          value={myTasks.length}
          subtitle={`${inProgressCount} currently in preparation`}
          icon={FileSpreadsheet}
          variant="blue"
          onClick={onNavigateToTasks}
        />
        <StatCard
          title="Due Today / Overdue"
          value={dueTodayCount + overdueCount}
          subtitle={`${overdueCount} statutory overdue items`}
          icon={Calendar}
          variant={overdueCount > 0 ? 'rose' : 'amber'}
          badge={overdueCount > 0 ? 'ACTION NEEDED' : 'CLEAR'}
          onClick={onNavigateToTasks}
        />
        <StatCard
          title="Submitted for Review"
          value={inReviewCount}
          subtitle="Waiting for Admin / Lead verification"
          icon={Eye}
          variant="amber"
          badge="IN CHECKING"
          onClick={onNavigateToTasks}
        />
        <StatCard
          title="Approved & Completed"
          value={completedCount}
          subtitle="Finalized by Practice Admin"
          icon={CheckCircle2}
          variant="emerald"
          badge="APPROVED"
          onClick={onNavigateToTasks}
        />
      </div>

      {/* Role Notice Alert */}
      <div className="p-5 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-4 flex-wrap text-sm text-blue-900 shadow-2xs">
        <div className="flex items-center gap-3">
          <ShieldAlert className="w-6 h-6 text-blue-600 shrink-0" />
          <div>
            <strong className="text-blue-950 font-bold text-base block">Statutory Workflow & Review Guardrail</strong>
            <span className="text-blue-800 font-medium">
              As a Staff Associate, you can move tasks through <strong>Pending Docs</strong> and <strong>In Progress</strong>, and then submit them as <strong>Under Review (Checking)</strong>. The Practice Admin / Lead Accountant conducts final verification and completes the filing.
            </span>
          </div>
        </div>
      </div>

      {/* My Active Tasks Queue */}
      <div className="bg-white rounded-3xl border border-slate-200/90 flex flex-col shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-brand-600" />
            <h3 className="text-base font-extrabold text-slate-900">My Priority Work Queue ({urgentMyTasks.length})</h3>
          </div>
          <button
            onClick={onNavigateToTasks}
            className="text-xs font-bold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1.5 transition-colors"
          >
            <span>View All My Tasks</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 divide-y divide-slate-100 overflow-y-auto max-h-[520px]">
          {isLoading ? (
            <div className="py-20 text-center text-sm text-slate-500 font-semibold">Loading your assigned queue...</div>
          ) : urgentMyTasks.length === 0 ? (
            <div className="py-24 text-center space-y-2">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <p className="text-base font-bold text-slate-800">You're all caught up!</p>
              <p className="text-xs text-slate-500 font-medium">No active tasks pending your action right now.</p>
            </div>
          ) : (
            urgentMyTasks.map((t) => {
              const isOverdue =
                isPast(parseISO(t.due_date)) && !isToday(parseISO(t.due_date));
              const isDueToday = isToday(parseISO(t.due_date));

              return (
                <div
                  key={t.id}
                  className="py-4 px-3 flex items-center justify-between gap-5 hover:bg-slate-50 rounded-2xl transition-all flex-wrap group border border-transparent hover:border-slate-200"
                >
                  {/* Left: Info */}
                  <div className="space-y-1.5 min-w-[260px] flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CategoryBadge category={t.category} />
                      <PriorityBadge priority={t.priority} />
                      <span
                        className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-md border ${
                          isOverdue
                            ? 'bg-rose-50 text-rose-800 border-rose-300'
                            : isDueToday
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {isOverdue ? `OVERDUE: ${t.due_date}` : `DUE: ${t.due_date}`}
                      </span>
                      {t.filing_period && (
                        <span className="text-xs font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 font-bold">
                          Period: {t.filing_period}
                        </span>
                      )}
                    </div>

                    <h4 className="text-base font-bold text-slate-900 group-hover:text-brand-700 transition-colors">
                      {t.title}
                    </h4>

                    <div className="flex items-center gap-4 text-xs text-slate-600 flex-wrap">
                      <div className="flex items-center gap-1.5 font-bold text-slate-800">
                        <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{t.client?.business_name}</span>
                      </div>
                      {t.client?.gstin && (
                        <span className="font-mono text-xs text-brand-800 font-bold bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                          GST: {t.client.gstin}
                        </span>
                      )}
                      {t.client?.pan && !t.client?.gstin && (
                        <span className="font-mono text-xs text-indigo-800 font-bold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                          PAN: {t.client.pan}
                        </span>
                      )}
                    </div>

                    {t.notes && (
                      <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-200 font-medium">
                        📝 {t.notes}
                      </p>
                    )}
                  </div>

                  {/* Right: Stage Control for Staff */}
                  <div className="flex items-center gap-3 shrink-0">
                    {t.status === 'pending_documents' && (
                      <button
                        onClick={() => handleStatusChange(t.id, 'in_progress')}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm transition-all"
                      >
                        Start Preparation →
                      </button>
                    )}

                    {t.status === 'in_progress' && (
                      <button
                        onClick={() => handleStatusChange(t.id, 'review')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-md shadow-amber-600/30 transition-all"
                      >
                        <Send className="w-4 h-4" />
                        <span>Submit for Review</span>
                      </button>
                    )}

                    {t.status === 'review' && (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold">
                        <Eye className="w-4 h-4" />
                        <span>In Review & Verification</span>
                      </span>
                    )}

                    <button
                      onClick={() => onOpenRemarks(t)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-300 transition-colors shadow-2xs"
                      title="Audit Remarks"
                    >
                      <MessageSquare className="w-4 h-4 text-brand-600" />
                      <span>Remarks ({t.remarks_count || 0})</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  </>
);
};
