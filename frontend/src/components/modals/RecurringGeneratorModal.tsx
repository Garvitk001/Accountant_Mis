import React, { useState } from 'react';
import { X, CalendarSync, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { tasksApi } from '../../services/api';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const RecurringGeneratorModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7)); // e.g. 2026-08
  const [isLoading, setIsLoading] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setResultMsg(null);

    try {
      const res = await tasksApi.generateRecurring(period);
      const count = (res as any).tasks_created ?? (res as any).created_count ?? 0;
      setResultMsg(res.message || `Generated ${count} tasks for ${period}`);
      onSuccess();
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      const errorText = typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
        ? detail.map((d: any) => d.msg || JSON.stringify(d)).join(', ')
        : 'Failed to auto-generate recurring compliance tasks.';
      setError(errorText);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <CalendarSync className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-extrabold text-slate-900">
              Recurring Compliance Automation Engine
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleGenerate} className="p-6 space-y-5 text-xs">
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {resultMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{resultMsg}</span>
            </div>
          )}

          <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-2xl space-y-2">
            <p className="font-extrabold text-indigo-950 text-sm flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>Statutory Rules Provisioned:</span>
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-700 font-semibold pl-1">
              <li><strong>TDS Challan 281</strong>: Auto-assigned due on 7th</li>
              <li><strong>GSTR-1 Outward Return</strong>: Auto-assigned due on 11th</li>
              <li><strong>Monthly Books Reconciliation</strong>: Due on 15th</li>
              <li><strong>GSTR-3B Summary Return</strong>: Auto-assigned due on 20th</li>
            </ul>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Select Filing Target Period (YYYY-MM)
            </label>
            <input
              type="month"
              required
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-slate-900 font-mono font-bold focus:outline-none focus:border-indigo-500 text-sm"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold shadow-sm transition-all flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isLoading ? 'Generating Compliances...' : 'Run Automation Engine'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
