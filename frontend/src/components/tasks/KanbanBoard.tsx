import React, { useState } from 'react';
import { Task, TaskStatus } from '../../types';
import { CategoryBadge } from '../common/CategoryBadge';
import { PriorityBadge } from '../common/PriorityBadge';
import {
  Calendar,
  MessageSquare,
  Building2,
  ChevronRight,
  ChevronLeft,
  Edit2,
  AlertTriangle,
  User as UserIcon,
} from 'lucide-react';
import { isPast, parseISO, isToday } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import { formatDateIST } from '../../utils/dateUtils';
import { PermissionGuardrailModal } from '../common/PermissionGuardrailModal';

interface Props {
  tasks: Task[];
  onStatusChange: (taskId: string, newStatus: TaskStatus) => void;
  onOpenRemarks: (task: Task) => void;
  onEditTask: (task: Task) => void;
}

interface ColumnConfig {
  id: TaskStatus;
  title: string;
  countColor: string;
  headerBg: string;
  badgeBg: string;
}

const COLUMNS: ColumnConfig[] = [
  {
    id: 'pending_documents',
    title: 'Pending Documents',
    countColor: 'text-slate-800',
    headerBg: 'bg-slate-100/90 text-slate-900',
    badgeBg: 'bg-slate-200 text-slate-800',
  },
  {
    id: 'in_progress',
    title: 'In Progress',
    countColor: 'text-blue-900',
    headerBg: 'bg-blue-50 text-blue-950',
    badgeBg: 'bg-blue-200 text-blue-900',
  },
  {
    id: 'review',
    title: 'Under Review / Sign-off',
    countColor: 'text-amber-900',
    headerBg: 'bg-amber-50 text-amber-950',
    badgeBg: 'bg-amber-200 text-amber-900',
  },
  {
    id: 'filed_done',
    title: 'Filed & Done',
    countColor: 'text-emerald-900',
    headerBg: 'bg-emerald-50 text-emerald-950',
    badgeBg: 'bg-emerald-200 text-emerald-900',
  },
];

export const KanbanBoard: React.FC<Props> = ({
  tasks,
  onStatusChange,
  onOpenRemarks,
  onEditTask,
}) => {
  const { isAdmin } = useAuth();
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [isGuardrailModalOpen, setIsGuardrailModalOpen] = useState(false);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    setDraggedTaskId(id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId) {
      if (status === 'filed_done' && !isAdmin) {
        setIsGuardrailModalOpen(true);
        setDraggedTaskId(null);
        return;
      }
      onStatusChange(taskId, status);
    }
    setDraggedTaskId(null);
  };

  const getNextStatus = (current: TaskStatus): TaskStatus | null => {
    const order: TaskStatus[] = ['pending_documents', 'in_progress', 'review', 'filed_done'];
    const idx = order.indexOf(current);
    if (idx >= order.length - 1) return null;
    const next = order[idx + 1];
    if (next === 'filed_done' && !isAdmin) return null;
    return next;
  };

  const getPrevStatus = (current: TaskStatus): TaskStatus | null => {
    const order: TaskStatus[] = ['pending_documents', 'in_progress', 'review', 'filed_done'];
    const idx = order.indexOf(current);
    return idx > 0 ? order[idx - 1] : null;
  };

  return (
    <>
      <PermissionGuardrailModal
        isOpen={isGuardrailModalOpen}
        onClose={() => setIsGuardrailModalOpen(false)}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 h-full items-start overflow-x-auto pb-4 w-full">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          const isFiledColumnRestricted = col.id === 'filed_done' && !isAdmin;

          return (
            <div
              key={col.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              className="bg-slate-100/70 rounded-3xl border border-slate-200 flex flex-col max-h-[calc(100vh-13rem)] min-w-[300px] shadow-2xs overflow-hidden"
            >
              {/* Column Header */}
              <div className={`p-4 border-b border-slate-200/80 flex items-center justify-between ${col.headerBg}`}>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold tracking-tight">{col.title}</span>
                  {isFiledColumnRestricted && (
                    <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-300">
                      Manager Sign-off
                    </span>
                  )}
                </div>
                <span
                  className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full ${col.badgeBg}`}
                >
                  {colTasks.length}
                </span>
              </div>

            {/* Cards Container */}
            <div className="p-3.5 flex-1 overflow-y-auto space-y-3 min-h-[220px]">
              {colTasks.length === 0 ? (
                <div className="h-44 border-2 border-dashed border-slate-300 rounded-2xl flex items-center justify-center text-slate-400 text-xs font-mono font-bold">
                  Drop tasks here
                </div>
              ) : (
                colTasks.map((task) => {
                  const isDueDatePast =
                    task.status !== 'filed_done' && isPast(parseISO(task.due_date)) && !isToday(parseISO(task.due_date));
                  const isDueToday = task.status !== 'filed_done' && isToday(parseISO(task.due_date));

                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      className={`bg-white border rounded-2xl p-4 space-y-3 transition-all duration-150 cursor-grab active:cursor-grabbing hover:shadow-md ${
                        draggedTaskId === task.id ? 'opacity-40 scale-95' : ''
                      } ${
                        isDueDatePast
                          ? 'border-rose-300 shadow-rose-50'
                          : isDueToday
                          ? 'border-amber-300 shadow-amber-50'
                          : 'border-slate-200/90 shadow-2xs'
                      }`}
                    >
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-1.5 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <CategoryBadge category={task.category} />
                          {task.filing_period && (
                            <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              {task.filing_period}
                            </span>
                          )}
                        </div>
                        <PriorityBadge priority={task.priority} />
                      </div>

                      {/* Title */}
                      <h4 className="text-base font-bold text-slate-900 leading-snug">
                        {task.title}
                      </h4>

                      {/* Client Info */}
                      <div className="flex items-center gap-2 text-slate-700 text-xs font-bold">
                        <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate">
                          {task.client?.business_name || 'Client'}
                        </span>
                      </div>

                      {/* Timeline: Received Date & Deadline */}
                      <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-slate-500 font-mono">
                          <span className="text-[11px]">
                            Recd: <strong className="text-slate-700">{task.received_date || task.created_at?.slice(0, 10) || 'N/A'}</strong>
                          </span>
                          <button
                            onClick={() => onEditTask(task)}
                            className="hover:underline font-bold text-slate-700 hover:text-brand-700 flex items-center gap-1"
                            title="Click to edit deadline & auto-update priority"
                          >
                            <span>Deadline:</span>
                            <span
                              className={`font-extrabold px-1.5 py-0.5 rounded border ${
                                isDueDatePast
                                  ? 'text-rose-800 bg-rose-50 border-rose-200'
                                  : isDueToday
                                  ? 'text-amber-800 bg-amber-50 border-amber-200'
                                  : 'text-slate-800 bg-slate-100 border-slate-200'
                              }`}
                            >
                              {task.due_date}
                            </span>
                          </button>
                        </div>

                        <div className="flex items-center justify-between pt-0.5">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isDueDatePast ? 'bg-rose-100 text-rose-800' :
                            isDueToday ? 'bg-amber-100 text-amber-800' :
                            'bg-slate-100 text-slate-600'
                          }`}>
                            {isDueDatePast ? 'Overdue' : isDueToday ? 'Due Today' : `Cutoff: ${task.due_date}`}
                          </span>

                          <div className="flex items-center gap-1 text-slate-600 text-xs font-semibold">
                            <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                            <span className="truncate max-w-[110px]">
                              {task.assigned_user?.full_name?.split(' ')[0] || 'Unassigned'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Action Bar */}
                      <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => onOpenRemarks(task)}
                            className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold text-slate-700 hover:text-brand-700 hover:bg-slate-100 border border-slate-200 transition-colors"
                            title="Audit Remarks"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-brand-600" />
                            <span>{task.remarks_count || 0}</span>
                          </button>

                          <button
                            onClick={() => onEditTask(task)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors"
                            title="Edit Task"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Quick Step Forward / Back */}
                        <div className="flex items-center gap-1">
                          {getPrevStatus(task.status) && (
                            <button
                              onClick={() => onStatusChange(task.id, getPrevStatus(task.status)!)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                              title="Move back"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                          )}
                          {getNextStatus(task.status) && (
                            <button
                              onClick={() => onStatusChange(task.id, getNextStatus(task.status)!)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-brand-600 text-slate-700 hover:text-white transition-colors"
                              title="Move next stage"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  </>
);
};
