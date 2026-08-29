import React, { useState, useEffect } from 'react';
import { X, Send, MessageSquare, Clock, Paperclip, FileText, Download, FileUp, Upload } from 'lucide-react';
import { Task, TaskRemark, TaskDocument } from '../../types';
import { tasksApi } from '../../services/api';
import { formatIST } from '../../utils/dateUtils';

interface Props {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onRemarkAdded: () => void;
}

export const TaskRemarkDrawer: React.FC<Props> = ({
  task,
  isOpen,
  onClose,
  onRemarkAdded,
}) => {
  const [activeTab, setActiveTab] = useState<'remarks' | 'documents'>('remarks');
  const [remarks, setRemarks] = useState<TaskRemark[]>([]);
  const [documents, setDocuments] = useState<TaskDocument[]>([]);
  const [newRemark, setNewRemark] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const fetchTaskDetail = async () => {
    if (!task) return;
    setIsLoading(true);
    try {
      const data = await tasksApi.getTask(task.id);
      setRemarks(data.remarks || []);
      const docs = await tasksApi.getDocuments(task.id);
      setDocuments(docs);
    } catch (err) {
      console.error('Failed to load task details:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && task) {
      fetchTaskDetail();
    }
  }, [isOpen, task]);

  if (!isOpen || !task) return null;

  const handleSubmitRemark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemark.trim()) return;

    setIsSubmitting(true);
    try {
      await tasksApi.addTaskRemark(task.id, newRemark.trim());
      setNewRemark('');
      await fetchTaskDetail();
      onRemarkAdded();
    } catch (err) {
      console.error('Failed to post remark:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setIsUploading(true);
      try {
        for (let i = 0; i < e.target.files.length; i++) {
          const file = e.target.files[i];
          await tasksApi.uploadDocument(task.id, file);
        }
        await fetchTaskDetail();
        onRemarkAdded();
      } catch (err) {
        console.error('Failed to upload file:', err);
      } finally {
        setIsUploading(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-lg bg-white border-l border-slate-200 h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <MessageSquare className="w-5 h-5 text-brand-600 shrink-0" />
            <div className="overflow-hidden">
              <h3 className="text-base font-extrabold text-slate-900 truncate">Task Activity & Files</h3>
              <p className="text-xs text-brand-700 font-bold truncate mt-0.5">
                {task.client?.business_name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Task Info Pill */}
        <div className="p-4 bg-slate-50 border-b border-slate-100 space-y-1.5 text-xs font-mono">
          <div className="flex justify-between">
            <span className="text-slate-500 font-bold">Task:</span>
            <span className="text-slate-900 font-extrabold truncate max-w-[220px]">{task.title}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 font-bold">Due Date:</span>
            <span className="text-amber-800 font-extrabold">{task.due_date}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 font-bold">Current Stage:</span>
            <span className="text-brand-800 font-extrabold uppercase">{task.status}</span>
          </div>
        </div>

        {/* Drawer Mode Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-100/70 p-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('remarks')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'remarks'
                ? 'bg-white text-slate-900 shadow-xs font-extrabold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Audit Trail ({remarks.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('documents')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'documents'
                ? 'bg-white text-slate-900 shadow-xs font-extrabold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Paperclip className="w-3.5 h-3.5 text-brand-600" />
            <span>Attached Documents ({documents.length})</span>
          </button>
        </div>

        {/* TAB 1: REMARKS & AUDIT */}
        {activeTab === 'remarks' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {isLoading ? (
                <div className="py-20 text-center text-xs text-slate-500 font-mono">
                  Loading audit notes...
                </div>
              ) : remarks.length === 0 ? (
                <div className="py-20 text-center text-xs text-slate-400 font-medium">
                  No remarks logged yet. Add initial audit note below.
                </div>
              ) : (
                remarks.map((rem) => (
                  <div
                    key={rem.id}
                    className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5 space-y-1.5 shadow-2xs"
                  >
                    <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-slate-900">
                          {rem.user?.full_name || 'Staff Associate'}
                        </span>
                        {rem.user?.role && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.2 rounded border uppercase ${
                              rem.user.role === 'admin'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-blue-50 text-blue-800 border-blue-200'
                            }`}
                          >
                            {rem.user.role}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1 font-medium whitespace-nowrap">
                        <Clock className="w-3 h-3" />
                        {formatIST(rem.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed font-medium">
                      {rem.remark}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Input Box */}
            <form onSubmit={handleSubmitRemark} className="p-4 border-t border-slate-100 bg-slate-50 flex gap-2">
              <input
                type="text"
                value={newRemark}
                onChange={(e) => setNewRemark(e.target.value)}
                placeholder="Log audit remark, ARN receipt, client note..."
                className="flex-1 bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-500 font-medium"
              />
              <button
                type="submit"
                disabled={isSubmitting || !newRemark.trim()}
                className="p-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white shadow-sm transition-all shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: DOCUMENTS & ATTACHMENTS */}
        {activeTab === 'documents' && (
          <div className="flex-1 flex flex-col overflow-hidden p-4 space-y-4">
            {/* Upload Zone */}
            <label className="border-2 border-dashed border-slate-300 hover:border-brand-500 bg-slate-50 hover:bg-brand-50/30 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer">
              <FileUp className="w-6 h-6 text-brand-600" />
              <div>
                <p className="text-xs font-extrabold text-slate-800">
                  {isUploading ? 'Uploading file...' : 'Click to Upload Document / File'}
                </p>
                <p className="text-[11px] text-slate-500">Invoices, challans, bank statements, returns (PDF, Excel, ZIP)</p>
              </div>
              <input
                type="file"
                multiple
                disabled={isUploading}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {/* Document List */}
            <div className="flex-1 overflow-y-auto space-y-2.5">
              {documents.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400 font-medium">
                  No documents attached yet. Click above to upload a file.
                </div>
              ) : (
                documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <div className="w-8 h-8 rounded-xl bg-brand-100 border border-brand-200 flex items-center justify-center text-brand-700 shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <p className="font-extrabold text-slate-900 truncate">{doc.filename}</p>
                        <p className="text-[10px] text-slate-500 font-mono">
                          {doc.file_size_formatted} • Uploaded by <strong className="text-slate-700">{doc.uploaded_by?.full_name || 'Team Member'}</strong> on {formatIST(doc.created_at)}
                        </p>
                      </div>
                    </div>

                    <a
                      href={tasksApi.getDownloadDocumentUrl(doc.id)}
                      download={doc.filename}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-brand-50 border border-slate-200 text-brand-700 font-bold rounded-xl text-xs transition-colors shrink-0 shadow-2xs cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
