import React, { useEffect, useState } from 'react';
import {
  Users,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  PieChart,
  Building2,
  MessageSquare,
  User as UserIcon,
  ShieldCheck,
  CalendarDays,
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { CategoryBadge } from '../components/common/CategoryBadge';
import { PriorityBadge } from '../components/common/PriorityBadge';
import { KpiMetrics, Task, TaskStatus } from '../types';
import { analyticsApi, tasksApi } from '../services/api';
import { isPast, parseISO, isToday } from 'date-fns';

interface Props {
  onNavigateToTasks: () => void;
  onNavigateToClients: () => void;
  onNavigateToMatrix: () => void;
  onOpenRecurringModal: () => void;
  onOpenRemarks: (task: Task) => void;
  onOpenNewTask?: () => void;
}

export const Dashboard: React.FC<Props> = ({
  onNavigateToTasks,
  onNavigateToClients,
  onNavigateToMatrix,
  onOpenRecurringModal,
  onOpenRemarks,
}) => {
  const [kpis, setKpis] = useState<KpiMetrics | null>(null);
  const [urgentTasks, setUrgentTasks] = useState<Task[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const [kpiData, tasksData] = await Promise.all([
        analyticsApi.getKpis(),
        tasksApi.getTasks({ limit: 150 }),
      ]);
      setKpis(kpiData);
      setAllTasks(tasksData);

      // Urgent: overdue, due today, or high priority pending
      const urgent = tasksData.filter((t) => {
        if (t.status === 'filed_done') return false;
        const d = parseISO(t.due_date);
        return isPast(d) || isToday(d) || t.priority === 'high';
      });
      setUrgentTasks(urgent.slice(0, 8));
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    try {
      await tasksApi.updateTaskStatus(taskId, newStatus, 'Quick update from Executive Dashboard');
      fetchDashboardData();
    } catch (err) {
      console.error('Status update failed:', err);
    }
  };

  if (isLoading && !kpis) {
    return (
      <div className="py-32 text-center">
        <div className="inline-block w-10 h-10 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm text-slate-600 font-semibold">Aggregating Compliance Analytics & Audit Trails...</p>
      </div>
    );
  }

  const totalTasks = kpis
    ? Object.values(kpis.category_breakdown).reduce((a, b) => a + b, 0) || 1
    : 1;

  return (
    <div className="space-y-6 w-full">
      {/* Top Practice Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-7 rounded-3xl border border-slate-800 flex items-center justify-between gap-6 flex-wrap shadow-md">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-black tracking-tight">
              Accounting & Tax Practice Dashboard
            </h2>
            <span className="text-xs font-mono font-extrabold px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 border border-brand-400/40 animate-pulse">
              LIVE MONITOR
            </span>
          </div>
          <p className="text-sm text-slate-300 font-medium">
            Real-time statutory filing monitor for GST, ITR, TDS, ROC, Bookkeeping & Statutory Audits.
          </p>
        </div>

        <button
          onClick={onOpenRecurringModal}
          className="inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-brand-500 hover:from-indigo-600 hover:to-brand-600 text-white text-sm font-extrabold shadow-lg shadow-indigo-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <Sparkles className="w-5 h-5 text-white" />
          <span>Generate Monthly Compliances</span>
        </button>
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Active Clients"
          value={kpis?.active_clients || 0}
          subtitle="Corporate & SME Masters enrolled"
          icon={Users}
          variant="blue"
          trend="100% KYC Verified"
          onClick={onNavigateToClients}
        />
        <StatCard
          title="Due Today"
          value={kpis?.due_today || 0}
          subtitle="Statutory filing deadlines today"
          icon={Calendar}
          variant="amber"
          badge={kpis?.due_today ? 'ACTION REQUIRED' : 'NO DEADLINES'}
          trend="Statutory cutoff at 11:59 PM"
          onClick={onNavigateToTasks}
        />
        <StatCard
          title="Overdue Filings"
          value={kpis?.overdue_filings || 0}
          subtitle="Late return liability alert"
          icon={AlertTriangle}
          variant="rose"
          badge={kpis?.overdue_filings ? 'CRITICAL ATTENTION' : 'CLEAR'}
          trend={kpis?.overdue_filings ? 'Interest / Late fee applicable' : 'Zero overdue filings'}
          onClick={onNavigateToTasks}
        />
        <StatCard
          title="Completed This Month"
          value={kpis?.completed_this_month || 0}
          subtitle="Filings acknowledged & closed"
          icon={CheckCircle2}
          variant="emerald"
          badge="FILED"
          trend="ARN & Receipts archived"
          onClick={onNavigateToTasks}
        />
      </div>

      {/* Periodic Filing Completion Velocity (Month, Quarter, Year) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm font-extrabold text-slate-900">
              Practice Filing Velocity & Completion Periods
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-500 font-bold">
            FY 2025-26 Performance
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-emerald-800 font-bold uppercase text-[10px]">This Month</p>
              <p className="text-2xl font-black text-emerald-950 mt-1">{kpis?.completed_this_month || 0}</p>
              <p className="text-[11px] text-emerald-700 font-sans mt-0.5">Statutory returns acknowledged</p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-emerald-200/80 flex items-center justify-center text-emerald-900 font-black">
              M
            </div>
          </div>

          <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-blue-800 font-bold uppercase text-[10px]">This Quarter (Q2)</p>
              <p className="text-2xl font-black text-blue-950 mt-1">{kpis?.completed_this_quarter || 0}</p>
              <p className="text-[11px] text-blue-700 font-sans mt-0.5">Quarterly returns & TDS filed</p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-blue-200/80 flex items-center justify-center text-blue-900 font-black">
              Q
            </div>
          </div>

          <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-indigo-800 font-bold uppercase text-[10px]">Financial Year (FY 2025-26)</p>
              <p className="text-2xl font-black text-indigo-950 mt-1">{kpis?.completed_this_year || 0}</p>
              <p className="text-[11px] text-indigo-700 font-sans mt-0.5">Total practice filings completed</p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-indigo-200/80 flex items-center justify-center text-indigo-900 font-black">
              FY
            </div>
          </div>
        </div>
      </div>

      {/* Team Member Performance & Workload Section */}
      {kpis?.team_performance && kpis.team_performance.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-brand-600" />
              <h3 className="text-sm font-extrabold text-slate-900">
                Team Member Workload & Performance Analytics
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-500 font-bold">
              {kpis.team_performance.length} Team Members Active
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/70 border-b border-slate-200 text-slate-700 uppercase font-mono font-extrabold text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">Team Member</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5 text-center">Assigned</th>
                  <th className="px-4 py-3.5 text-center">In Progress</th>
                  <th className="px-4 py-3.5 text-center">Under Review</th>
                  <th className="px-4 py-3.5 text-center">Completed</th>
                  <th className="px-5 py-3.5 text-right">Completion Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {kpis.team_performance.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-xs shrink-0">
                          {m.full_name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-900">{m.full_name}</p>
                          <p className="text-[11px] text-slate-500">{m.designation}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                          m.role === 'admin'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}
                      >
                        {m.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-bold text-slate-800">
                      {m.assigned_count}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-bold text-blue-700">
                      {m.in_progress_count}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-bold text-amber-700">
                      {m.in_review_count}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-bold text-emerald-700">
                      {m.completed_count}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono">
                      <div className="inline-flex items-center gap-2">
                        <div className="w-20 bg-slate-200 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full"
                            style={{ width: `${m.completion_rate_percent}%` }}
                          />
                        </div>
                        <span className="font-extrabold text-slate-900 min-w-[40px]">
                          {m.completion_rate_percent}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Main Grid: Urgent Tasks Feed + Category Distribution */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Urgent Tasks Section (2 Cols on XL) */}
        <div className="xl:col-span-2 bg-white rounded-3xl border border-slate-200/90 flex flex-col shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <h3 className="text-base font-extrabold text-slate-900">Urgent Compliance Filings & Action Items</h3>
            </div>
            <button
              onClick={onNavigateToTasks}
              className="text-xs font-bold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1.5 transition-colors"
            >
              <span>View Full Pipeline ({allTasks.length})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 divide-y divide-slate-100 overflow-y-auto max-h-[540px]">
            {urgentTasks.length === 0 ? (
              <div className="py-24 text-center space-y-2">
                <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto" />
                <p className="text-base font-bold text-slate-800">All filings are completely up-to-date.</p>
                <p className="text-xs text-slate-500 font-medium">No overdue or critical tasks pending right now.</p>
              </div>
            ) : (
              urgentTasks.map((t) => {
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
                          {isOverdue ? `OVERDUE: ${t.due_date}` : `DUE TODAY: ${t.due_date}`}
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
                        <div className="flex items-center gap-1 text-slate-500 font-medium">
                          <UserIcon className="w-3.5 h-3.5" />
                          <span>Assignee: {t.assigned_user?.full_name?.split(' ')[0] || 'Unassigned'}</span>
                        </div>
                      </div>

                      {t.notes && (
                        <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-200 font-medium">
                          📝 {t.notes}
                        </p>
                      )}
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2.5 shrink-0">
                      <select
                        value={t.status}
                        onChange={(e) => handleStatusChange(t.id, e.target.value as TaskStatus)}
                        className="text-xs font-bold rounded-xl px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 focus:outline-none focus:border-brand-500 cursor-pointer shadow-2xs"
                      >
                        <option value="pending_documents">⏳ Pending Docs</option>
                        <option value="in_progress">⚡ In Progress</option>
                        <option value="review">🔍 Under Review</option>
                        <option value="filed_done">✅ Filed / Done</option>
                      </select>

                      <button
                        onClick={() => onOpenRemarks(t)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-300 transition-colors shadow-2xs"
                        title="Audit Remarks"
                      >
                        <MessageSquare className="w-4 h-4 text-brand-600" />
                        <span>Remarks</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Compliance Distribution & Statutory Calendar */}
        <div className="space-y-6">
          {/* Category Breakdown Card */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <PieChart className="w-5 h-5 text-brand-600" />
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                  Compliance Distribution
                </h3>
              </div>
              <span className="text-xs font-mono font-bold text-slate-500">Total: {totalTasks}</span>
            </div>

            <div className="space-y-3.5 pt-1">
              {kpis?.category_breakdown &&
                Object.entries(kpis.category_breakdown).map(([cat, count]) => {
                  const pct = Math.round((count / totalTasks) * 100);
                  return (
                    <div key={cat} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-800">{cat}</span>
                        <span className="font-mono text-slate-600">
                          {count} tasks <span className="text-slate-400">({pct}%)</span>
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden p-0.5 border border-slate-200">
                        <div
                          className="bg-gradient-to-r from-brand-500 to-indigo-500 h-full rounded-full transition-all duration-700 shadow-2xs"
                          style={{ width: `${Math.max(5, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Statutory Tax Deadlines Calendar Box */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-2.5">
              <CalendarDays className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-extrabold text-slate-900">Indian Statutory Due Date Schedule</h3>
            </div>
            <div className="space-y-2 text-xs font-mono pt-1">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-700 font-semibold">TDS Payment (Challan 281)</span>
                <span className="text-amber-800 font-extrabold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">7th of Month</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-700 font-semibold">GSTR-1 Monthly Return</span>
                <span className="text-brand-800 font-extrabold bg-brand-50 px-2 py-0.5 rounded border border-brand-200">11th of Month</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-700 font-semibold">Monthly Bank & Books Recon</span>
                <span className="text-cyan-800 font-extrabold bg-cyan-50 px-2 py-0.5 rounded border border-cyan-200">15th of Month</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-700 font-semibold">GSTR-3B Summary Return</span>
                <span className="text-indigo-800 font-extrabold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">20th of Month</span>
              </div>
            </div>
          </div>

          {/* Compliance Matrix Quick Launch Banner */}
          <div
            onClick={onNavigateToMatrix}
            className="bg-gradient-to-br from-indigo-50 via-white to-brand-50 border border-indigo-200 p-6 rounded-3xl cursor-pointer hover:border-brand-400 hover:shadow-md transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-xs font-mono font-extrabold text-brand-700 uppercase tracking-wider">
                  HEATMAP GRID
                </span>
                <h4 className="text-base font-extrabold text-slate-900 group-hover:text-brand-700 transition-colors">
                  Compliance Matrix Grid
                </h4>
                <p className="text-xs text-slate-600 font-medium">
                  Open client vs. monthly filing spreadsheet heatmap.
                </p>
              </div>
              <ArrowRight className="w-6 h-6 text-brand-600 group-hover:translate-x-1.5 transition-transform" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
