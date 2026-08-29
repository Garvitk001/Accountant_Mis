import React from 'react';
import { TaskPriority } from '../../types';
import { Flame, ShieldAlert, ArrowDown } from 'lucide-react';

interface Props {
  priority: TaskPriority;
  size?: 'sm' | 'md';
}

export const PriorityBadge: React.FC<Props> = ({ priority, size = 'md' }) => {
  const pad = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  if (priority === 'high') {
    return (
      <span className={`inline-flex items-center gap-1 font-bold rounded-lg bg-rose-50 text-rose-800 border border-rose-200 shadow-2xs ${pad}`}>
        <Flame className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
        High Priority
      </span>
    );
  }
  if (priority === 'medium') {
    return (
      <span className={`inline-flex items-center gap-1 font-bold rounded-lg bg-amber-50 text-amber-800 border border-amber-200 shadow-2xs ${pad}`}>
        <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
        Medium
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1 font-semibold rounded-lg bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs ${pad}`}>
      <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
      Low
    </span>
  );
};
