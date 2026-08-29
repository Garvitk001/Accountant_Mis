import React, { useState, useEffect } from 'react';
import { Grid3X3, Sparkles, RefreshCw, Layers } from 'lucide-react';
import { ComplianceMatrixGrid } from '../components/matrix/ComplianceMatrixGrid';
import { ComplianceMatrixResponse } from '../types';
import { analyticsApi, tasksApi } from '../services/api';

interface Props {
  onOpenRecurringModal: () => void;
}

export const ComplianceMatrix: React.FC<Props> = ({ onOpenRecurringModal }) => {
  const [matrixData, setMatrixData] = useState<ComplianceMatrixResponse | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchMatrix = async () => {
    setIsLoading(true);
    try {
      const params: any = {};
      if (categoryFilter) params.category = categoryFilter;

      const data = await analyticsApi.getComplianceMatrix(params);
      setMatrixData(data);
    } catch (err) {
      console.error('Failed to load compliance matrix:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMatrix();
  }, [categoryFilter]);

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await tasksApi.updateTaskStatus(taskId, newStatus as any, 'Status modified via Compliance Matrix Grid');
      fetchMatrix();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update status');
      fetchMatrix();
    }
  };

  return (
    <div className="space-y-4 flex flex-col h-[calc(100vh-6.5rem)] w-full">
      {/* Top Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5">
            <Grid3X3 className="w-6 h-6 text-brand-600" />
            <h2 className="text-base font-extrabold text-slate-900">
              Statutory Compliance Master Matrix
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-bold hidden sm:inline">
            Heatmap (Clients × Filing Periods)
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {/* Category Filter */}
          <div className="flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-brand-500 font-medium"
            >
              <option value="">All Compliance Types</option>
              <option value="GST">GST Returns (GSTR-1 / 3B)</option>
              <option value="ITR">Income Tax (ITR / Advance Tax)</option>
              <option value="TDS">TDS Returns (Form 26Q / 24Q)</option>
              <option value="ROC">ROC / MCA Filings</option>
              <option value="BOOKKEEPING">Books & Financials</option>
              <option value="AUDIT">Tax & Statutory Audits</option>
            </select>
          </div>

          <button
            onClick={fetchMatrix}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
            title="Refresh Matrix"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={onOpenRecurringModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold shadow-sm transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate Period Tasks</span>
          </button>
        </div>
      </div>

      {/* Main Grid View */}
      <div className="flex-1 overflow-hidden">
        {isLoading && !matrixData ? (
          <div className="py-24 text-center">
            <div className="inline-block w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mb-2" />
            <p className="text-sm text-slate-600 font-semibold">Generating statutory compliance matrix...</p>
          </div>
        ) : (
          <ComplianceMatrixGrid
            data={matrixData}
            onStatusChange={handleStatusChange}
          />
        )}
      </div>
    </div>
  );
};
