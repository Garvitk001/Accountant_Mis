import React, { useEffect, useState } from 'react';
import {
  X,
  Building2,
  Phone,
  Mail,
  User as UserIcon,
  Plus,
  Calendar,
} from 'lucide-react';
import { Client, Task } from '../../types';
import { clientsApi } from '../../services/api';
import { StatusPill } from '../common/StatusPill';
import { CategoryBadge } from '../common/CategoryBadge';

interface Props {
  client: Client | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenNewTaskForClient: (clientId: string) => void;
}

export const ClientProfileDrawer: React.FC<Props> = ({
  client,
  isOpen,
  onClose,
  onOpenNewTaskForClient,
}) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && client) {
      setIsLoading(true);
      clientsApi
        .getClientTasks(client.id)
        .then((res) => setTasks(res))
        .catch((err) => console.error(err))
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, client]);

  if (!isOpen || !client) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-xl bg-white border-l border-slate-200 h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-start justify-between bg-slate-50">
          <div className="space-y-1 overflow-hidden">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-brand-600 shrink-0" />
              <h3 className="text-lg font-extrabold text-slate-900 truncate">
                {client.business_name}
              </h3>
            </div>
            {client.trade_name && (
              <p className="text-xs text-slate-500 font-semibold pl-7">
                Trade: {client.trade_name}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Client Master Details */}
        <div className="p-6 border-b border-slate-100 space-y-4 text-xs">
          {/* Statutory Row */}
          <div className="grid grid-cols-2 gap-3 font-mono">
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-sans font-bold uppercase text-slate-500 block mb-1">
                GSTIN (15-DIGIT)
              </span>
              <span className="font-extrabold text-brand-800 text-xs">
                {client.gstin || 'Not Registered'}
              </span>
            </div>
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-sans font-bold uppercase text-slate-500 block mb-1">
                PAN (10-DIGIT)
              </span>
              <span className="font-extrabold text-indigo-800 text-xs">
                {client.pan || 'N/A'}
              </span>
            </div>
          </div>

          {/* Contact Details */}
          <div className="grid grid-cols-2 gap-3 text-slate-600 font-medium">
            {client.contact_person && (
              <div className="flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-slate-400" />
                <span className="text-slate-900 font-bold">{client.contact_person}</span>
              </div>
            )}
            {client.phone && (
              <div className="flex items-center gap-2 font-mono">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>{client.phone}</span>
              </div>
            )}
            {client.email && (
              <div className="flex items-center gap-2 col-span-2 truncate">
                <Mail className="w-4 h-4 text-slate-400" />
                <span className="truncate">{client.email}</span>
              </div>
            )}
          </div>
        </div>

        {/* Filing History & Task List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Compliance Filing History ({tasks.length})
            </h4>
            <button
              onClick={() => onOpenNewTaskForClient(client.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Filing</span>
            </button>
          </div>

          {isLoading ? (
            <div className="py-20 text-center text-xs text-slate-500 font-mono">
              Loading filing records...
            </div>
          ) : tasks.length === 0 ? (
            <div className="py-20 text-center text-xs text-slate-400">
              No statutory compliance filings found for this client.
            </div>
          ) : (
            <div className="space-y-3">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 space-y-2.5 shadow-2xs hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <CategoryBadge category={task.category} size="sm" />
                      {task.filing_period && (
                        <span className="text-xs font-mono font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                          {task.filing_period}
                        </span>
                      )}
                    </div>
                    <StatusPill status={task.status} size="sm" />
                  </div>

                  <h5 className="font-bold text-slate-900 text-sm">{task.title}</h5>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1 font-mono">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Due: {task.due_date}</span>
                    </div>
                    <span className="font-sans text-slate-600 font-medium">
                      Assignee: {task.assigned_user?.full_name?.split(' ')[0] || 'Unassigned'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
