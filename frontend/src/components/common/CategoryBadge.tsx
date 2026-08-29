import React from 'react';
import { ComplianceCategory } from '../../types';

interface Props {
  category: ComplianceCategory;
  size?: 'sm' | 'md' | 'lg';
}

export const CategoryBadge: React.FC<Props> = ({ category, size = 'md' }) => {
  const configs: Record<ComplianceCategory, { label: string; style: string }> = {
    GST: { label: 'GST Return', style: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
    ITR: { label: 'ITR / Direct Tax', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
    TDS: { label: 'TDS / Challan', style: 'bg-purple-50 text-purple-800 border-purple-200' },
    ROC: { label: 'ROC / MCA', style: 'bg-orange-50 text-orange-800 border-orange-200' },
    BOOKKEEPING: { label: 'Bookkeeping', style: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
    AUDIT: { label: 'Tax Audit', style: 'bg-rose-50 text-rose-800 border-rose-200' },
    PAYROLL: { label: 'Payroll & PF/ESIC', style: 'bg-teal-50 text-teal-800 border-teal-200' },
    INTERNAL_AUDIT: { label: 'Internal Audit', style: 'bg-amber-50 text-amber-800 border-amber-200' },
    ADVISORY: { label: 'Tax Advisory', style: 'bg-blue-50 text-blue-800 border-blue-200' },
    CUSTOMS_FEMA: { label: 'Customs & FEMA', style: 'bg-lime-50 text-lime-800 border-lime-200' },
    TRANSFER_PRICING: { label: 'Transfer Pricing', style: 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200' },
    MSME_BANKING: { label: 'MSME & Banking', style: 'bg-sky-50 text-sky-800 border-sky-200' },
    OTHER: { label: 'General / Other', style: 'bg-slate-100 text-slate-800 border-slate-200' },
  };

  const conf = configs[category] || { label: category, style: 'bg-slate-100 text-slate-800 border-slate-200' };
  const pad = size === 'sm' ? 'px-2 py-0.5 text-xs' : size === 'lg' ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-block font-mono font-bold rounded-lg border uppercase tracking-wider shadow-2xs ${pad} ${conf.style}`}>
      {conf.label}
    </span>
  );
};
