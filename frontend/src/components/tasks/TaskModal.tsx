import React, { useState, useEffect } from 'react';
import { X, Calendar, AlertCircle, Clock, Sparkles, Building2, User, FileText, CheckCircle2, Lock, Paperclip, Upload, FileUp, Download } from 'lucide-react';
import { Task, Client, User as UserType, ComplianceCategory, TaskPriority, TaskStatus, TaskDocument } from '../../types';
import { tasksApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatIST } from '../../utils/dateUtils';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  clients: Client[];
  users: UserType[];
  taskToEdit?: Task | null;
}

export const TaskModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSuccess,
  clients,
  users,
  taskToEdit,
}) => {
  const { isAdmin } = useAuth();
  const [clientId, setClientId] = useState('');
  const [assignedUserId, setAssignedUserId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ComplianceCategory>('GST');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [isManualPriority, setIsManualPriority] = useState(false);
  const [status, setStatus] = useState<TaskStatus>('pending_documents');
  const [receivedDate, setReceivedDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [filingPeriod, setFilingPeriod] = useState('');
  const [notes, setNotes] = useState('');
  const [filesToUpload, setFilesToUpload] = useState<File[]>([]);
  const [existingDocs, setExistingDocs] = useState<TaskDocument[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Helper to compute priority based on deadline
  const getDeadlineStats = (deadlineStr: string) => {
    if (!deadlineStr) return { daysLeft: 0, autoPriority: 'medium' as TaskPriority, text: 'No date set' };
    const target = new Date(deadlineStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    target.setHours(0, 0, 0, 0);
    const diffTime = target.getTime() - today.getTime();
    const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let autoPriority: TaskPriority = 'low';
    let text = '';

    if (daysLeft < 0) {
      autoPriority = 'high';
      text = `Overdue by ${Math.abs(daysLeft)} day(s)`;
    } else if (daysLeft === 0) {
      autoPriority = 'high';
      text = 'Due Today (Critical Cutoff)';
    } else if (daysLeft <= 3) {
      autoPriority = 'high';
      text = `Due in ${daysLeft} days (Urgent)`;
    } else if (daysLeft <= 7) {
      autoPriority = 'medium';
      text = `Due in ${daysLeft} days (Normal)`;
    } else {
      autoPriority = 'low';
      text = `Due in ${daysLeft} days (Adequate time)`;
    }

    return { daysLeft, autoPriority, text };
  };

  useEffect(() => {
    if (taskToEdit) {
      setClientId(taskToEdit.client_id);
      setAssignedUserId(taskToEdit.assigned_user_id || '');
      setTitle(taskToEdit.title);
      setCategory(taskToEdit.category);
      setPriority(taskToEdit.priority);
      setIsManualPriority(true);
      setStatus(taskToEdit.status);
      setReceivedDate(taskToEdit.received_date || '');
      setDueDate(taskToEdit.due_date);
      setFilingPeriod(taskToEdit.filing_period || '');
      setNotes(taskToEdit.notes || '');
      setFilesToUpload([]);

      // Fetch documents for this task
      tasksApi.getDocuments(taskToEdit.id).then((docs) => setExistingDocs(docs)).catch(() => {});
    } else {
      setClientId(clients[0]?.id || '');
      setAssignedUserId('');
      setTitle('');
      setCategory('GST');
      setPriority('medium');
      setIsManualPriority(false);
      setStatus('pending_documents');
      const today = new Date().toISOString().slice(0, 10);
      setReceivedDate(today);
      setDueDate('');
      setFilingPeriod(today.slice(0, 7));
      setNotes('');
      setFilesToUpload([]);
      setExistingDocs([]);
    }
    setError(null);
  }, [taskToEdit, clients, isOpen]);

  const handleDueDateChange = (newDate: string) => {
    setDueDate(newDate);
    if (!isManualPriority && newDate) {
      const { autoPriority } = getDeadlineStats(newDate);
      setPriority(autoPriority);
    }
  };

  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFilesToUpload((prev) => [...prev, ...newFiles]);
    }
  };

  const handleRemoveFile = (index: number) => {
    setFilesToUpload((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) {
      setError('Please select a client business.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    if (!dueDate) {
      setError('Please set a statutory due date / deadline.');
      return;
    }

    if (status === 'filed_done' && !isAdmin) {
      setError('Permission Denied: Only Practice Lead / Admin can mark tasks as Filed/Done.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const payload: Partial<Task> = {
        client_id: clientId,
        assigned_user_id: assignedUserId || null,
        title: title.trim(),
        category,
        priority,
        status,
        received_date: receivedDate || null,
        due_date: dueDate,
        filing_period: filingPeriod.trim() || null,
        notes: notes.trim() || null,
      };

      let createdOrUpdatedTaskId = '';

      if (taskToEdit) {
        const updated = await tasksApi.updateTask(taskToEdit.id, payload);
        createdOrUpdatedTaskId = updated.id;
      } else {
        const created = await tasksApi.createTask(payload);
        createdOrUpdatedTaskId = created.id;
      }

      // Upload attached files if any
      if (filesToUpload.length > 0 && createdOrUpdatedTaskId) {
        for (const file of filesToUpload) {
          try {
            await tasksApi.uploadDocument(createdOrUpdatedTaskId, file);
          } catch (uploadErr) {
            console.error('Failed to upload file:', file.name, uploadErr);
          }
        }
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 'Failed to save task. Please check details.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const deadlineStats = getDeadlineStats(dueDate);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-8">
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-100 flex items-center justify-center text-brand-600">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900">
                {taskToEdit ? 'Update Statutory Compliance Task' : 'New Compliance Assignment'}
              </h3>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                Set client assignment, received date, and statutory deadline with auto-priority.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form with Larger Typography & Airy Spacing */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 font-bold text-sm flex items-center gap-3 shadow-2xs">
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Client select */}
          <div>
            <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
              Client Master Account <span className="text-rose-500">*</span>
            </label>
            <select
              disabled={!!taskToEdit}
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-base text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-bold disabled:opacity-60 shadow-2xs"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.business_name} ({c.gstin || c.pan || 'Non-GST'})
                </option>
              ))}
            </select>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
              Compliance Task Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. GSTR-3B Return Filing, TDS Form 26Q, Bookkeeping..."
              className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-base text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-bold shadow-2xs"
            />
          </div>

          {/* Timeline & Auto-Priority Box */}
          <div className="p-5 rounded-3xl bg-indigo-50/70 border border-indigo-200/80 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-extrabold text-slate-900 flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-indigo-600" />
                <span>Task Timeline & Auto-Priority Engine</span>
              </span>
              <span className={`text-xs font-extrabold px-3 py-1 rounded-full border shadow-2xs ${
                priority === 'high' ? 'bg-rose-100 text-rose-900 border-rose-300' :
                priority === 'medium' ? 'bg-amber-100 text-amber-900 border-amber-300' :
                'bg-emerald-100 text-emerald-900 border-emerald-300'
              }`}>
                {deadlineStats.text}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                  Task Getting Date (Received)
                </label>
                <input
                  type="date"
                  value={receivedDate}
                  onChange={(e) => setReceivedDate(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 font-mono font-bold shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                  Filing Deadline (Due Date) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => handleDueDateChange(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 font-mono font-black shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* Category & Priority */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplianceCategory)}
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-bold shadow-2xs"
              >
                <option value="GST">GST Return (GSTR-1, 3B, 9)</option>
                <option value="ITR">ITR / Direct Tax (ITR 1-7)</option>
                <option value="TDS">TDS / Challan & 26Q/27Q</option>
                <option value="ROC">ROC / MCA Annual Returns</option>
                <option value="BOOKKEEPING">Bookkeeping & Reconciliations</option>
                <option value="AUDIT">Tax & Statutory Audit</option>
                <option value="PAYROLL">Payroll, PF, ESIC & PT</option>
                <option value="INTERNAL_AUDIT">Internal & Stock Audit</option>
                <option value="ADVISORY">Tax Advisory & Notices</option>
                <option value="CUSTOMS_FEMA">Customs & FEMA Compliance</option>
                <option value="TRANSFER_PRICING">Transfer Pricing (3CEB / 15CA)</option>
                <option value="MSME_BANKING">MSME & Banking Project Reports</option>
                <option value="OTHER">General Compliance Task</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                  Priority
                </label>
                {!isManualPriority && (
                  <span className="text-xs text-indigo-700 font-extrabold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Auto-computed
                  </span>
                )}
              </div>
              <select
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value as TaskPriority);
                  setIsManualPriority(true);
                }}
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-bold shadow-2xs"
              >
                <option value="high">🔥 High Priority (≤ 3 days left)</option>
                <option value="medium">⚡ Medium Priority (4-7 days left)</option>
                <option value="low">☕ Low Priority (&gt; 7 days left)</option>
              </select>
            </div>
          </div>

          {/* Filing Period & Assignee */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
                Filing Period
              </label>
              <input
                type="text"
                value={filingPeriod}
                onChange={(e) => setFilingPeriod(e.target.value)}
                placeholder="2026-08 or Q2-2026"
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-mono font-bold shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
                Assigned Team Member
              </label>
              <select
                value={assignedUserId}
                onChange={(e) => setAssignedUserId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-semibold shadow-2xs"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.role === 'admin' ? 'Manager' : 'Team Member'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filing Stage / Status with Guardrail */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                Filing Stage
              </label>
              {!isAdmin && (
                <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-amber-600" /> Manager Sign-off Required for Completion
                </span>
              )}
            </div>
            <select
              value={status}
              onChange={(e) => {
                const nextStatus = e.target.value as TaskStatus;
                if (nextStatus === 'filed_done' && !isAdmin) {
                  setError('Only Practice Manager can finalize tasks to Filed/Done stage. Please select Under Review.');
                  return;
                }
                setError(null);
                setStatus(nextStatus);
              }}
              className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-black shadow-2xs"
            >
              <option value="pending_documents">⏳ Pending Documents</option>
              <option value="in_progress">⚡ In Progress</option>
              <option value="review">🔍 Under Review (Ready for Manager Sign-off)</option>
              <option value="filed_done" disabled={!isAdmin}>
                {isAdmin ? '✅ Filed / Done (Manager Approval)' : '🔒 Filed / Done (Manager Only)'}
              </option>
            </select>
          </div>

          {/* Document Upload & Sharing Section */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-brand-600" />
                <span>Task Documents & Supporting Files</span>
              </label>
              <span className="text-[11px] font-bold text-slate-500">
                {filesToUpload.length + existingDocs.length} attached
              </span>
            </div>

            {/* Existing Documents list */}
            {existingDocs.length > 0 && (
              <div className="space-y-1.5 pb-2">
                <p className="text-[11px] font-bold text-slate-600 font-mono">Previously Uploaded Files:</p>
                <div className="space-y-1">
                  {existingDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-2.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="w-4 h-4 text-brand-600 shrink-0" />
                        <div className="truncate">
                          <p className="font-bold text-slate-900 truncate">{doc.filename}</p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {doc.file_size_formatted} • by {doc.uploaded_by?.full_name || 'Team Member'} on {formatIST(doc.created_at)}
                          </p>
                        </div>
                      </div>
                      <a
                        href={tasksApi.getDownloadDocumentUrl(doc.id)}
                        download={doc.filename}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold rounded-lg text-[11px] transition-colors shrink-0"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Selected files pending upload */}
            {filesToUpload.length > 0 && (
              <div className="space-y-1 pb-1">
                <p className="text-[11px] font-bold text-brand-700 font-mono">Files to Upload:</p>
                {filesToUpload.map((file, idx) => (
                  <div
                    key={idx}
                    className="p-2 bg-brand-50/60 border border-brand-200 rounded-xl flex items-center justify-between text-xs font-mono"
                  >
                    <span className="font-bold text-slate-900 truncate max-w-[320px]">{file.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500">{(file.size / 1024).toFixed(1)} KB</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(idx)}
                        className="text-rose-600 hover:text-rose-800 font-black p-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* File dropzone picker */}
            <label className="border-2 border-dashed border-slate-300 hover:border-brand-500 bg-white hover:bg-brand-50/30 rounded-xl p-3.5 flex items-center justify-center gap-2.5 text-xs text-slate-600 font-bold transition-all cursor-pointer">
              <FileUp className="w-4 h-4 text-brand-600" />
              <span>Click to attach client invoices, challans, returns or bank statements...</span>
              <input
                type="file"
                multiple
                onChange={handleFileSelection}
                className="hidden"
              />
            </label>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
              Preparation Notes & Instructions
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Sales register received on 15th, awaiting purchase invoices for reconciliation..."
              className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-medium leading-relaxed shadow-2xs"
            />
          </div>

          {/* Footer actions */}
          <div className="pt-6 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-8 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-black text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-2"
            >
              {isLoading ? 'Saving...' : taskToEdit ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
