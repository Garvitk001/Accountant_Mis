import React from 'react';
import { TaskStatus } from '../../types';
import { CheckCircle2, Clock, Eye, AlertCircle } from 'lucide-react';

interface Props {
  status: TaskStatus;
  size?: 'sm' | 'md' | 'lg';
}

export const StatusPill: React.FC<Props> = ({ status, size = 'md' }) => {
  const configs: Record<TaskStatus, { label: string; bg: string; text: string; border: string; icon: React.ReactNode }> = {
    pending_documents: {
      label: 'Pending Docs',
      bg: 'bg-slate-100',
      text: 'text-slate-800 font-bold',
      border: 'border-slate-300',
      icon: <Clock className="w-4 h-4 text-slate-600" />,
    },
    in_progress: {
      label: 'In Progress',
      bg: 'bg-blue-50',
      text: 'text-blue-800 font-extrabold',
      border: 'border-blue-300',
      icon: <AlertCircle className="w-4 h-4 text-blue-600" />,
    },
    review: {
      label: 'Under Review',
      bg: 'bg-amber-50',
      text: 'text-amber-800 font-extrabold',
      border: 'border-amber-300',
      icon: <Eye className="w-4 h-4 text-amber-600" />,
    },
    filed_done: {
      label: 'Filed / Done',
      bg: 'bg-emerald-50',
      text: 'text-emerald-800 font-extrabold',
      border: 'border-emerald-300',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
    },
  };

  const config = configs[status] || configs.pending_documents;
  const padding =
    size === 'sm'
      ? 'px-2.5 py-1 text-xs'
      : size === 'lg'
      ? 'px-4 py-2 text-sm'
      : 'px-3.5 py-1.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border shadow-2xs ${config.bg} ${config.text} ${config.border} ${padding} transition-all`}
    >
      {config.icon}
      <span>{config.label}</span>
    </span>
  );
};
