import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Search,
  RefreshCw,
  Clock,
  User as UserIcon,
  MessageSquare,
  Filter,
  CheckCircle2,
  Calendar,
  Building2,
  Paperclip,
  Tag,
  Sparkles,
  ArrowRight,
  SlidersHorizontal,
  X,
  RotateCcw,
  Check,
} from 'lucide-react';
import { ActivityLogItem, User, Client } from '../types';
import { authApi, clientsApi } from '../services/api';
import { formatIST, formatRelativeTime } from '../utils/dateUtils';
import { CategoryBadge } from '../components/common/CategoryBadge';

export const PracticeAuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [clients, setClients] = useState<Client[]>([]);

  // Toggle for Filter section
  const [showFilters, setShowFilters] = useState<boolean>(false);

  // Filter States
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [dateFilterMode, setDateFilterMode] = useState<string>('all'); // 'all', '1', '7', '15', '30', 'custom'
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedClient, setSelectedClient] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const days = ['1', '7', '15', '30'].includes(dateFilterMode) ? parseInt(dateFilterMode) : undefined;
      const customStart = dateFilterMode === 'custom' && startDate ? startDate : undefined;
      const customEnd = dateFilterMode === 'custom' && endDate ? endDate : undefined;

      const [logsData, usersData, clientsData] = await Promise.all([
        authApi.getAuditTrail({
          user_id: selectedUser || undefined,
          days: days,
          start_date: customStart,
          end_date: customEnd,
          category: selectedCategory || undefined,
          client_id: selectedClient || undefined,
          search: searchQuery.trim() || undefined,
          limit: 250,
        }),
        authApi.getUsers(),
        clientsApi.getClients(),
      ]);

      setLogs(logsData);
      setUsers(usersData);
      setClients(clientsData);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  const handleApplyFilters = () => {
    fetchData();
  };

  const handleResetFilters = () => {
    setSelectedUser('');
    setDateFilterMode('all');
    setStartDate('');
    setEndDate('');
    setSelectedCategory('');
    setSelectedClient('');
    setSearchQuery('');
    
    // Immediately reload data with cleared filters
    setIsLoading(true);
    authApi.getAuditTrail({ limit: 250 })
      .then((data) => setLogs(data))
      .catch((err) => console.error('Failed to reset audit logs:', err))
      .finally(() => setIsLoading(false));
  };

  const activeFilterCount = [
    selectedUser ? 1 : 0,
    dateFilterMode !== 'all' ? 1 : 0,
    selectedCategory ? 1 : 0,
    selectedClient ? 1 : 0,
    searchQuery ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  // Metrics on loaded logs
  const remarkCount = logs.filter((l) => !l.description.includes('Status updated') && !l.description.includes('Document uploaded')).length;
  const stageChangeCount = logs.filter((l) => l.description.includes('Status updated')).length;
  const docUploadCount = logs.filter((l) => l.description.includes('Document uploaded') || l.description.includes('📎')).length;

  return (
    <div className="space-y-5 w-full flex flex-col h-[calc(100vh-6.5rem)]">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-3xl border border-slate-800 flex items-center justify-between gap-4 flex-wrap shadow-md">
        <div>
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 text-brand-400" />
            <h2 className="text-xl font-black tracking-tight">
              Practice Audit Trail & Team Activity
            </h2>
          </div>
          <p className="text-xs text-slate-300 font-medium mt-1">
            Complete operational audit of team actions, prepare notes, stage transitions, and file uploads across all client firms in IST.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-[11px] font-mono text-emerald-400 font-bold bg-emerald-950/80 px-2.5 py-1 rounded-lg border border-emerald-800/60">
              ● Live Sync (Asia/Kolkata IST)
            </span>
          </div>
          <button
            onClick={fetchData}
            className="p-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors border border-slate-700 cursor-pointer"
            title="Refresh Audit Logs"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Top Search & Toggle Bar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-3xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3 flex-wrap">
        <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[260px] relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search keyword, ARN, prepare note, stage change..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-900 focus:outline-none focus:border-brand-500 font-medium"
          />
        </form>

        <div className="flex items-center gap-2">
          {/* Toggle Filter Button */}
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer shadow-2xs border ${
              showFilters
                ? 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100'
                : activeFilterCount > 0
                ? 'bg-brand-50 border-brand-300 text-brand-900 hover:bg-brand-100'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {showFilters ? (
              <>
                <X className="w-4 h-4 text-rose-600" />
                <span>Close Filters</span>
              </>
            ) : (
              <>
                <Filter className="w-4 h-4 text-brand-600" />
                <span>Show Filters</span>
                {activeFilterCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-brand-600 text-white text-[10px] flex items-center justify-center font-mono">
                    {activeFilterCount}
                  </span>
                )}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Filter Panel */}
      {showFilters && (
        <div className="bg-white p-5 rounded-3xl border-2 border-brand-200 shadow-md space-y-4 animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-brand-600" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Audit Trail Query Filters
              </span>
            </div>
            <span className="text-xs font-mono text-slate-500">
              Showing: <strong className="text-slate-900">{logs.length}</strong> matching records
            </span>
          </div>

          {/* Row 1: Dropdown Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {/* Team Member Filter */}
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-slate-600 mb-1">
                Team Member
              </label>
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-bold focus:outline-none focus:border-brand-500"
              >
                <option value="">All Team Members</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.role.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {/* Compliance Category Filter */}
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-slate-600 mb-1">
                Compliance Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-bold focus:outline-none focus:border-brand-500"
              >
                <option value="">All Categories</option>
                <option value="GST">GST Return</option>
                <option value="ITR">ITR / Direct Tax</option>
                <option value="TDS">TDS / Challan</option>
                <option value="ROC">ROC / MCA</option>
                <option value="BOOKKEEPING">Bookkeeping</option>
                <option value="AUDIT">Audit</option>
                <option value="PAYROLL">Payroll & PF/ESIC</option>
                <option value="INTERNAL_AUDIT">Internal Audit</option>
                <option value="ADVISORY">Tax Advisory</option>
                <option value="CUSTOMS_FEMA">Customs & FEMA</option>
                <option value="TRANSFER_PRICING">Transfer Pricing</option>
                <option value="MSME_BANKING">MSME & Banking</option>
                <option value="OTHER">Other / General</option>
              </select>
            </div>

            {/* Client Firm Filter */}
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-slate-600 mb-1">
                Client Business
              </label>
              <select
                value={selectedClient}
                onChange={(e) => setSelectedClient(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-bold focus:outline-none focus:border-brand-500"
              >
                <option value="">All Client Firms</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.business_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Date Filters */}
          <div className="space-y-2 pt-1 border-t border-slate-100">
            <label className="block text-[11px] font-extrabold uppercase text-slate-600">
              Date Period / Timeline
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs font-bold overflow-x-auto">
                {[
                  { id: 'all', label: 'All Time' },
                  { id: '1', label: '1 Day (Today)' },
                  { id: '7', label: '7 Days' },
                  { id: '15', label: '15 Days' },
                  { id: '30', label: '1 Month' },
                  { id: 'custom', label: 'Custom Range' },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setDateFilterMode(preset.id)}
                    className={`px-3 py-1.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                      dateFilterMode === preset.id
                        ? 'bg-white text-slate-900 shadow-xs font-black'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Custom Date Pickers */}
              {dateFilterMode === 'custom' && (
                <div className="flex items-center gap-2 flex-wrap">
                  <div>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 font-mono"
                    />
                  </div>
                  <span className="text-slate-400 text-xs font-bold">to</span>
                  <div>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 font-mono"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Row 3: Action Buttons (Apply & Clear) */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="px-4 py-2 rounded-xl text-slate-500 hover:text-slate-800 font-bold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyFilters}
                className="inline-flex items-center gap-1.5 px-6 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs shadow-sm hover:shadow transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Apply Filters</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Activity Counters Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <span className="text-slate-500 font-bold">Total Actions:</span>
          <span className="text-sm font-black text-slate-900">{logs.length}</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <span className="text-slate-500 font-bold">Prepare Notes:</span>
          <span className="text-sm font-black text-indigo-700">{remarkCount}</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <span className="text-slate-500 font-bold">Stage Moves:</span>
          <span className="text-sm font-black text-amber-700">{stageChangeCount}</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <span className="text-slate-500 font-bold">File Uploads:</span>
          <span className="text-sm font-black text-emerald-700">{docUploadCount}</span>
        </div>
      </div>

      {/* Main Audit Activity Stream */}
      <div className="flex-1 bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
        <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-slate-700 font-mono">
            Chronological Activity Stream
          </span>
          <span className="text-xs font-mono text-slate-500">
            {logs.length} records in view
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 divide-y divide-slate-100">
          {isLoading ? (
            <div className="py-24 text-center text-xs text-slate-500 font-mono">
              Loading practice activity log stream...
            </div>
          ) : logs.length === 0 ? (
            <div className="py-24 text-center text-xs text-slate-400 font-medium">
              No activity logs found for the selected filter parameters.
            </div>
          ) : (
            logs.map((item) => {
              const isStageChange = item.description.includes('Status updated');
              const isFileUpload = item.description.includes('Document uploaded') || item.description.includes('📎');

              return (
                <div
                  key={item.id}
                  className="pt-3.5 first:pt-0 flex items-start gap-4 hover:bg-slate-50/60 p-2.5 rounded-2xl transition-colors"
                >
                  {/* Author Avatar & Role */}
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-sm shrink-0 shadow-2xs">
                    {item.user_name.charAt(0).toUpperCase()}
                  </div>

                  {/* Main Event Content */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-slate-900">
                          {item.user_name}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                            item.user_role === 'admin'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-blue-50 text-blue-800 border-blue-200'
                          }`}
                        >
                          {item.user_role}
                        </span>

                        {isFileUpload ? (
                          <span className="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                            <Paperclip className="w-3 h-3 text-emerald-600" /> Document Upload
                          </span>
                        ) : isStageChange ? (
                          <span className="text-[10px] font-mono font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1">
                            <ArrowRight className="w-3 h-3 text-amber-600" /> Stage Transition
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono font-bold bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded border border-indigo-200 flex items-center gap-1">
                            <MessageSquare className="w-3 h-3 text-indigo-600" /> Audit Note
                          </span>
                        )}
                      </div>

                      {/* IST Timestamps */}
                      <div className="text-right text-xs font-mono text-slate-500 shrink-0">
                        <span className="font-bold text-slate-700">{formatIST(item.timestamp)}</span>
                        <span className="text-[11px] text-slate-400 block">({formatRelativeTime(item.timestamp)})</span>
                      </div>
                    </div>

                    {/* Task Title & Client context */}
                    <div className="flex items-center gap-2 text-xs flex-wrap font-mono">
                      <span className="font-extrabold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {item.task_title}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-600 font-bold flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {item.client_name}
                      </span>
                    </div>

                    {/* Description Text */}
                    <p className="text-xs text-slate-700 leading-relaxed font-medium bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
