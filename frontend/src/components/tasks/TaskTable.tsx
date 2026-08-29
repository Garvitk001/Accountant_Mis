import React from 'react';
import { Task, TaskStatus } from '../../types';
import { CategoryBadge } from '../common/CategoryBadge';
import { PriorityBadge } from '../common/PriorityBadge';
import {
  MessageSquare,
  Edit2,
  Download,
  AlertTriangle,
  ArrowUpDown,
  Calendar,
  Clock,
} from 'lucide-react';
import { isPast, parseISO, isToday, differenceInDays } from 'date-fns';

interface Props {
  tasks: Task[];
  onStatusChange: (taskId: string, newStatus: TaskStatus) => void;
  onOpenRemarks: (task: Task) => void;
  onEditTask: (task: Task) => void;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  onSortChange: (column: string) => void;
}

export const TaskTable: React.FC<Props> = ({
  tasks,
  onStatusChange,
  onOpenRemarks,
  onEditTask,
  sortBy,
  sortOrder,
  onSortChange,
}) => {
  const exportToCSV = () => {
    if (tasks.length === 0) return;
    const headers = [
      'Task Title',
      'Client Business Name',
      'Client GSTIN',
      'Client PAN',
      'Category',
      'Filing Period',
      'Received Date',
      'Due Date (Deadline)',
      'Priority',
      'Status',
      'Assignee',
      'Notes',
    ];

    const rows = tasks.map((t) => [
      `"${t.title.replace(/"/g, '""')}"`,
      `"${(t.client?.business_name || '').replace(/"/g, '""')}"`,
      `"${t.client?.gstin || ''}"`,
      `"${t.client?.pan || ''}"`,
      t.category,
      t.filing_period || '',
      t.received_date || t.created_at?.slice(0, 10) || '',
      t.due_date,
      t.priority,
      t.status,
      `"${(t.assigned_user?.full_name || 'Unassigned').replace(/"/g, '""')}"`,
      `"${(t.notes || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Compliance_Tasks_Schedule_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden">
      {/* Table Toolbar */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider">
            Showing <strong className="text-slate-900">{tasks.length}</strong> compliance assignments
          </span>
        </div>

        <button
          onClick={exportToCSV}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-300 transition-colors shadow-2xs"
          title="Export CSV"
        >
          <Download className="w-4 h-4 text-brand-600" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Table Area */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-slate-100/80 sticky top-0 z-10 text-slate-700 font-extrabold uppercase tracking-wider border-b border-slate-200 select-none">
            <tr>
              <th
                onClick={() => onSortChange('title')}
                className="py-3.5 px-4 cursor-pointer hover:text-slate-900"
              >
                <div className="flex items-center gap-1.5">
                  <span>Compliance Task</span>
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                </div>
              </th>
              <th className="py-3.5 px-4">Client Master</th>
              <th className="py-3.5 px-3">Category</th>
              <th className="py-3.5 px-3">Period</th>
              <th className="py-3.5 px-3.5">Task Received</th>
              <th
                onClick={() => onSortChange('due_date')}
                className="py-3.5 px-4 cursor-pointer hover:text-slate-900"
              >
                <div className="flex items-center gap-1.5">
                  <span>Deadline (Due Date)</span>
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                </div>
              </th>
              <th className="py-3.5 px-3">Priority</th>
              <th className="py-3.5 px-4">Filing Stage</th>
              <th className="py-3.5 px-4">Assignee</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tasks.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-20 text-center text-slate-400 font-mono">
                  No statutory tasks found matching criteria.
                </td>
              </tr>
            ) : (
              tasks.map((task) => {
                const dueDateParsed = parseISO(task.due_date);
                const isOverdue = task.status !== 'filed_done' && isPast(dueDateParsed) && !isToday(dueDateParsed);
                const isDueToday = task.status !== 'filed_done' && isToday(dueDateParsed);
                const daysLeft = differenceInDays(dueDateParsed, new Date());

                return (
                  <tr
                    key={task.id}
                    className="hover:bg-slate-50 transition-colors group"
                  >
                    {/* Title */}
                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        <p className="font-bold text-slate-900 text-sm group-hover:text-brand-700 transition-colors">
                          {task.title}
                        </p>
                        {task.notes && (
                          <p className="text-[11px] text-slate-500 truncate max-w-xs">
                            {task.notes}
                          </p>
                        )}
                      </div>
                    </td>

                    {/* Client */}
                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        <p className="font-bold text-slate-800 text-xs">
                          {task.client?.business_name}
                        </p>
                        <p className="font-mono text-[11px] text-brand-700 font-semibold">
                          {task.client?.gstin || task.client?.pan || 'Non-GST'}
                        </p>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-3">
                      <CategoryBadge category={task.category} size="sm" />
                    </td>

                    {/* Period */}
                    <td className="py-3.5 px-3 font-mono text-slate-700 font-semibold text-xs">
                      {task.filing_period || '-'}
                    </td>

                    {/* Task Received Date (Getting Date) */}
                    <td className="py-3.5 px-3.5">
                      <span className="font-mono font-medium text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded-md border border-slate-200">
                        {task.received_date || task.created_at?.slice(0, 10) || 'N/A'}
                      </span>
                    </td>

                    {/* Deadline (Due Date) with countdown */}
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => onEditTask(task)}
                        className="text-left group/deadline focus:outline-none"
                        title="Click to update deadline & auto-recalculate priority"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 font-mono font-extrabold text-xs px-2.5 py-1 rounded-md border transition-all group-hover/deadline:ring-2 group-hover/deadline:ring-brand-500/30 ${
                              isOverdue
                                ? 'bg-rose-50 text-rose-800 border-rose-300'
                                : isDueToday
                                ? 'bg-amber-50 text-amber-800 border-amber-300 animate-pulse'
                                : 'bg-slate-100 text-slate-800 border-slate-200'
                            }`}
                          >
                            {isOverdue && <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />}
                            {task.due_date}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 block mt-0.5 group-hover/deadline:text-brand-600">
                          {isOverdue
                            ? 'Overdue'
                            : isDueToday
                            ? 'Due Today'
                            : daysLeft <= 3
                            ? `${daysLeft}d left (Urgent)`
                            : `${daysLeft}d left`}
                        </span>
                      </button>
                    </td>

                    {/* Priority */}
                    <td className="py-3.5 px-3">
                      <PriorityBadge priority={task.priority} size="sm" />
                    </td>

                    {/* Status Dropdown */}
                    <td className="py-3.5 px-4">
                      <select
                        value={task.status}
                        onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
                        className="text-xs font-bold rounded-xl px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 focus:outline-none focus:border-brand-500 cursor-pointer shadow-2xs"
                      >
                        <option value="pending_documents">⏳ Pending Docs</option>
                        <option value="in_progress">⚡ In Progress</option>
                        <option value="review">🔍 Review</option>
                        <option value="filed_done">✅ Filed / Done</option>
                      </select>
                    </td>

                    {/* Assignee */}
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                      {task.assigned_user?.full_name || 'Unassigned'}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onOpenRemarks(task)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-slate-600 hover:text-brand-700 hover:bg-slate-100 border border-slate-200 text-xs font-bold transition-colors"
                          title="Audit Trail Remarks"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>{task.remarks_count || 0}</span>
                        </button>

                        <button
                          onClick={() => onEditTask(task)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          title="Update Task & Deadline"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
