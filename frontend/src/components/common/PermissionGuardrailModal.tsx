import React from 'react';
import { Lock, ShieldAlert, X, ArrowRight, CheckCircle2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  actionHint?: string;
}

export const PermissionGuardrailModal: React.FC<Props> = ({
  isOpen,
  onClose,
  title = 'Partner Sign-off Required',
  message = 'Only Practice Admin / Lead Accountant can approve and mark filings as Completed / Filed.',
  actionHint = 'As a staff associate, please move the task to "Under Review / Sign-off" for partner verification.',
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 select-none">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 relative overflow-hidden">
        {/* Top Accent Strip */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500" />

        {/* Header with Lock Icon */}
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0 shadow-2xs">
            <Lock className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded-full border border-amber-200">
                RBAC Guardrail Active
              </span>
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="text-base font-black text-slate-900 mt-1">
              {title}
            </h3>
          </div>
        </div>

        {/* Body content */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/90 space-y-2 text-xs">
          <p className="text-slate-800 font-semibold leading-relaxed">
            {message}
          </p>
          <div className="pt-2 border-t border-slate-200 flex items-start gap-2 text-amber-900 font-medium">
            <ArrowRight className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{actionHint}</span>
          </div>
        </div>

        {/* Footer Button */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>I Understand, Got It</span>
          </button>
        </div>
      </div>
    </div>
  );
};
