import React from 'react';
import { LucideIcon } from 'lucide-react';

interface Props {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: LucideIcon;
  variant?: 'emerald' | 'amber' | 'rose' | 'blue' | 'slate';
  badge?: string;
  trend?: string;
  onClick?: () => void;
}

export const StatCard: React.FC<Props> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'slate',
  badge,
  trend,
  onClick,
}) => {
  const variantStyles = {
    emerald: {
      border: 'border-emerald-200/90 hover:border-emerald-400',
      iconBg: 'bg-emerald-100 text-emerald-700 border border-emerald-300/60',
      glow: 'hover:shadow-emerald-100/80',
      valueColor: 'text-emerald-700',
      badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold',
    },
    amber: {
      border: 'border-amber-200/90 hover:border-amber-400',
      iconBg: 'bg-amber-100 text-amber-700 border border-amber-300/60',
      glow: 'hover:shadow-amber-100/80',
      valueColor: 'text-amber-700',
      badgeBg: 'bg-amber-50 text-amber-800 border-amber-200 font-bold',
    },
    rose: {
      border: 'border-rose-200/90 hover:border-rose-400',
      iconBg: 'bg-rose-100 text-rose-700 border border-rose-300/60',
      glow: 'hover:shadow-rose-100/80',
      valueColor: 'text-rose-700',
      badgeBg: 'bg-rose-50 text-rose-800 border-rose-200 font-bold',
    },
    blue: {
      border: 'border-blue-200/90 hover:border-blue-400',
      iconBg: 'bg-blue-100 text-blue-700 border border-blue-300/60',
      glow: 'hover:shadow-blue-100/80',
      valueColor: 'text-blue-700',
      badgeBg: 'bg-blue-50 text-blue-800 border-blue-200 font-bold',
    },
    slate: {
      border: 'border-slate-200/90 hover:border-slate-300',
      iconBg: 'bg-slate-100 text-slate-700 border border-slate-300/60',
      glow: 'hover:shadow-slate-200/80',
      valueColor: 'text-slate-900',
      badgeBg: 'bg-slate-100 text-slate-700 border-slate-200 font-bold',
    },
  };

  const style = variantStyles[variant];

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-2xl p-5 border ${style.border} shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between min-h-[145px] ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">{title}</p>
          <div className="flex items-baseline gap-2.5">
            <span className={`text-3xl lg:text-4xl font-black font-mono tracking-tight ${style.valueColor}`}>
              {value}
            </span>
            {badge && (
              <span className={`text-xs px-2.5 py-0.5 rounded-lg border shadow-2xs ${style.badgeBg}`}>
                {badge}
              </span>
            )}
          </div>
        </div>

        <div className={`p-3.5 rounded-2xl ${style.iconBg} shrink-0 shadow-2xs`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>

      {/* Bottom Subtitle / Trend */}
      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span className="font-semibold text-slate-600">{subtitle || 'Statutory records'}</span>
        {trend && <span className="font-mono font-medium text-slate-500">{trend}</span>}
      </div>
    </div>
  );
};
