import React, { useState, useEffect, useRef } from 'react';
import { Plus, Search, Calendar, Sparkles, Bell, AlertTriangle, Flame, Clock, CheckCircle2, X } from 'lucide-react';
import { format, isPast, parseISO, isToday, differenceInDays } from 'date-fns';
import { tasksApi } from '../../services/api';
import { Task } from '../../types';

interface Props {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenNewTask: () => void;
  onOpenNewClient: () => void;
  onOpenRecurring: () => void;
  onOpenTaskDetails?: (task: Task) => void;
}

export const Header: React.FC<Props> = ({
  searchQuery,
  onSearchChange,
  onOpenNewTask,
  onOpenNewClient,
  onOpenRecurring,
  onOpenTaskDetails,
}) => {
  const currentDateFormatted = format(new Date(), 'EEE, dd MMM yyyy');
  const [urgentTasks, setUrgentTasks] = useState<Task[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const fetchUrgentTasks = async () => {
    try {
      const data = await tasksApi.getTasks({ limit: 100 });
      const filtered = data.filter((t) => {
        if (t.status === 'filed_done') return false;
        const due = parseISO(t.due_date);
        const daysLeft = differenceInDays(due, new Date());
        return isPast(due) || isToday(due) || t.priority === 'high' || daysLeft <= 3;
      });
      setUrgentTasks(filtered);
    } catch (err) {
      console.error('Failed to load urgent task notifications:', err);
    }
  };

  useEffect(() => {
    fetchUrgentTasks();
    const interval = setInterval(fetchUrgentTasks, 60000);
    return () => clearInterval(interval);
  }, []);

  // Click outside to close notification dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const overdueCount = urgentTasks.filter((t) => isPast(parseISO(t.due_date)) && !isToday(parseISO(t.due_date))).length;
  const dueTodayCount = urgentTasks.filter((t) => isToday(parseISO(t.due_date))).length;

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 sticky top-0 z-20 shadow-2xs">
      {/* Search Input */}
      <div className="flex items-center gap-2 max-w-lg w-full relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search GSTIN, PAN, Client trade name, Compliance title..."
          className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20 transition-all placeholder:text-slate-400 font-medium"
        />
      </div>

      {/* Center Fiscal Year Indicator */}
      <div className="hidden md:flex items-center gap-2.5 px-4 py-1.5 rounded-xl bg-slate-100/80 border border-slate-200 text-xs text-slate-800 font-mono shadow-2xs">
        <Calendar className="w-4 h-4 text-brand-600 shrink-0" />
        <span className="font-extrabold text-brand-800">FY 2025-26</span>
        <span className="text-slate-300">•</span>
        <span className="text-slate-600 font-semibold">{currentDateFormatted}</span>
      </div>

      {/* Action Buttons & Notifications */}
      <div className="flex items-center gap-2.5">
        {/* Notification Bell Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors relative cursor-pointer"
            title="Statutory Alerts & Urgent Tasks"
          >
            <Bell className="w-4 h-4" />
            {urgentTasks.length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-600 text-white rounded-full text-[10px] font-black font-mono flex items-center justify-center border-2 border-white shadow-xs animate-pulse">
                {urgentTasks.length > 99 ? '99+' : urgentTasks.length}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden z-50 animate-in zoom-in-95 duration-150">
              <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-rose-400" />
                  <h4 className="text-xs font-black uppercase tracking-wider">
                    Statutory & Priority Alerts
                  </h4>
                </div>
                <button
                  onClick={() => setIsNotifOpen(false)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Status Pill Bar */}
              <div className="p-2.5 bg-slate-100/90 border-b border-slate-200 grid grid-cols-2 gap-2 text-center text-xs font-mono">
                <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-xl p-1.5 font-bold">
                  <span>Overdue: <strong>{overdueCount}</strong></span>
                </div>
                <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-1.5 font-bold">
                  <span>Due Today: <strong>{dueTodayCount}</strong></span>
                </div>
              </div>

              {/* Task Items List */}
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 p-2">
                {urgentTasks.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 font-medium">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-1.5 opacity-80" />
                    All statutory filings are up to date!
                  </div>
                ) : (
                  urgentTasks.map((t) => {
                    const isOver = isPast(parseISO(t.due_date)) && !isToday(parseISO(t.due_date));
                    const isTod = isToday(parseISO(t.due_date));

                    return (
                      <div
                        key={t.id}
                        onClick={() => {
                          if (onOpenTaskDetails) onOpenTaskDetails(t);
                          setIsNotifOpen(false);
                        }}
                        className="p-2.5 hover:bg-slate-50 rounded-2xl transition-colors cursor-pointer space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-extrabold text-slate-900 truncate max-w-[200px]">
                            {t.title}
                          </span>
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                              isOver
                                ? 'bg-rose-100 text-rose-800'
                                : isTod
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {isOver ? 'Overdue' : isTod ? 'Due Today' : t.due_date}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-500 truncate">
                          {t.client?.business_name} • Assigned to <strong className="text-slate-700">{t.assigned_user?.full_name || 'Unassigned'}</strong>
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={onOpenRecurring}
          className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold transition-all shadow-2xs cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-indigo-600" />
          <span>Auto-Generate</span>
        </button>

        <button
          onClick={onOpenNewClient}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold transition-all shadow-2xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Client</span>
        </button>

        <button
          onClick={onOpenNewTask}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold shadow-sm hover:shadow transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Task</span>
        </button>
      </div>
    </header>
  );
};
