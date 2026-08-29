import React, { useState } from 'react';
import { ComplianceMatrixResponse, ComplianceCell } from '../../types';
import {
  CheckCircle2,
  Clock,
  Eye,
  AlertCircle,
  Building2,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import { isPast, parseISO, isToday } from 'date-fns';

interface Props {
  data: ComplianceMatrixResponse | null;
  onStatusChange: (taskId: string, newStatus: string) => void;
}

export const ComplianceMatrixGrid: React.FC<Props> = ({ data, onStatusChange }) => {
  const [activeCell, setActiveCell] = useState<{
    rowIdx: number;
    colKey: string;
    cell: ComplianceCell;
  } | null>(null);

  if (!data || data.rows.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-20 text-center space-y-2 shadow-sm">
        <Building2 className="w-12 h-12 text-slate-400 mx-auto" />
        <p className="text-base font-bold text-slate-800">No compliance matrix data available.</p>
        <p className="text-xs text-slate-500 font-medium">Generate recurring statutory tasks to view the matrix.</p>
      </div>
    );
  }

  const renderCellIndicator = (cell: ComplianceCell | null) => {
    if (!cell || !cell.status) {
      return (
        <span className="w-4 h-4 rounded-full bg-slate-200 border border-slate-300 inline-block opacity-60" />
      );
    }

    const isOverdue =
      cell.status !== 'filed_done' &&
      cell.due_date &&
      isPast(parseISO(cell.due_date)) &&
      !isToday(parseISO(cell.due_date));

    if (cell.status === 'filed_done') {
      return (
        <div
          title={`Filed / Acknowledged - ${cell.category}`}
          className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center justify-center shadow-2xs hover:scale-110 transition-transform cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
        </div>
      );
    }

    if (cell.status === 'review') {
      return (
        <div
          title={`Under CA Review - ${cell.category} (Due: ${cell.due_date})`}
          className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 border border-amber-300 flex items-center justify-center shadow-2xs hover:scale-110 transition-transform cursor-pointer"
        >
          <Eye className="w-4 h-4" />
        </div>
      );
    }

    if (cell.status === 'in_progress') {
      return (
        <div
          title={`In Preparation - ${cell.category} (Due: ${cell.due_date})`}
          className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-2xs hover:scale-110 transition-transform cursor-pointer ${
            isOverdue
              ? 'bg-rose-100 text-rose-800 border border-rose-300 animate-pulse'
              : 'bg-blue-100 text-blue-800 border border-blue-300'
          }`}
        >
          <AlertCircle className="w-4 h-4" />
        </div>
      );
    }

    return (
      <div
        title={`Pending Documents - ${cell.category} (Due: ${cell.due_date})`}
        className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-2xs hover:scale-110 transition-transform cursor-pointer ${
          isOverdue
            ? 'bg-rose-100 text-rose-800 border border-rose-300 animate-pulse'
            : 'bg-slate-100 text-slate-700 border border-slate-300'
        }`}
      >
        <Clock className="w-4 h-4" />
      </div>
    );
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden">
      {/* Legend Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 flex-wrap gap-3 text-xs">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="font-extrabold text-slate-700 uppercase tracking-wider">Status Legend:</span>
          <div className="flex items-center gap-1.5 font-bold text-emerald-800">
            <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 inline-block shadow-2xs" />
            <span>Filed / Done</span>
          </div>
          <div className="flex items-center gap-1.5 font-bold text-amber-800">
            <span className="w-3.5 h-3.5 rounded-full bg-amber-500 inline-block shadow-2xs" />
            <span>Under Review</span>
          </div>
          <div className="flex items-center gap-1.5 font-bold text-blue-800">
            <span className="w-3.5 h-3.5 rounded-full bg-blue-500 inline-block shadow-2xs" />
            <span>In Progress</span>
          </div>
          <div className="flex items-center gap-1.5 font-bold text-slate-700">
            <span className="w-3.5 h-3.5 rounded-full bg-slate-400 inline-block shadow-2xs" />
            <span>Pending Docs</span>
          </div>
          <div className="flex items-center gap-1.5 font-bold text-rose-800">
            <span className="w-3.5 h-3.5 rounded-full bg-rose-500 inline-block shadow-2xs animate-pulse" />
            <span>Overdue Alert</span>
          </div>
        </div>

        <span className="text-xs text-slate-500 font-semibold font-mono">
          Click any cell for quick status update
        </span>
      </div>

      {/* Grid Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-slate-100 sticky top-0 z-10 text-slate-700 font-extrabold uppercase tracking-wider border-b border-slate-200 select-none">
            <tr>
              <th className="py-4 px-6 min-w-[280px] sticky left-0 z-20 bg-slate-100 shadow-xs">
                Client Master & GSTIN
              </th>
              {data.periods.map((period) => (
                <th
                  key={period}
                  className="py-4 px-4 text-center min-w-[120px] font-mono border-l border-slate-200"
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{period}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.rows.map((row, rIdx) => (
              <tr
                key={row.client_id}
                className="hover:bg-slate-50 transition-colors"
              >
                {/* Client column */}
                <td className="py-4 px-6 sticky left-0 z-10 bg-white group-hover:bg-slate-50 border-r border-slate-100 shadow-2xs">
                  <div className="space-y-1">
                    <p className="font-extrabold text-slate-900 text-sm truncate max-w-xs">
                      {row.client_name}
                    </p>
                    <div className="flex items-center gap-2 font-mono text-xs">
                      {row.gstin ? (
                        <span className="text-brand-800 font-bold bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                          {row.gstin}
                        </span>
                      ) : (
                        <span className="text-indigo-800 font-bold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                          {row.pan || 'Non-GST'}
                        </span>
                      )}
                    </div>
                  </div>
                </td>

                {/* Period Cells */}
                {data.periods.map((period) => {
                  const cell = row.cells[period] || null;

                  return (
                    <td
                      key={period}
                      onClick={() => {
                        if (cell && cell.task_id) {
                          setActiveCell({ rowIdx: rIdx, colKey: period, cell });
                        }
                      }}
                      className="py-3 px-4 text-center border-l border-slate-100 hover:bg-brand-50/40 transition-colors"
                    >
                      <div className="flex items-center justify-center">
                        {renderCellIndicator(cell)}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Quick Status Modal on Cell Click */}
      {activeCell && activeCell.cell.task_id && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-base font-extrabold text-slate-900">
                  {activeCell.cell.category} Compliance
                </h4>
                <p className="text-xs font-mono font-bold text-brand-700">
                  Period: {activeCell.cell.filing_period}
                </p>
              </div>
              <button
                onClick={() => setActiveCell(null)}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-semibold">Statutory Due Date:</span>
                <span className="font-mono font-bold text-slate-800">
                  {activeCell.cell.due_date || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-semibold">Current Stage:</span>
                <span className="font-mono font-extrabold text-brand-800 uppercase">
                  {activeCell.cell.status}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Transition Filing Stage:
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <button
                  onClick={() => {
                    onStatusChange(activeCell.cell.task_id!, 'pending_documents');
                    setActiveCell(null);
                  }}
                  className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition-colors"
                >
                  ⏳ Pending Docs
                </button>
                <button
                  onClick={() => {
                    onStatusChange(activeCell.cell.task_id!, 'in_progress');
                    setActiveCell(null);
                  }}
                  className="p-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 transition-colors"
                >
                  ⚡ In Progress
                </button>
                <button
                  onClick={() => {
                    onStatusChange(activeCell.cell.task_id!, 'review');
                    setActiveCell(null);
                  }}
                  className="p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors"
                >
                  🔍 Under Review
                </button>
                <button
                  onClick={() => {
                    onStatusChange(activeCell.cell.task_id!, 'filed_done');
                    setActiveCell(null);
                  }}
                  className="p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors"
                >
                  ✅ Filed / Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
