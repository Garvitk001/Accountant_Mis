import React from 'react';
import {
  X,
  Printer,
  Download,
  BookOpen,
  ShieldCheck,
  CheckCircle2,
  Building2,
  Users,
  KanbanSquare,
  CalendarSync,
  FileCheck2,
  Shield,
  FileText,
  Lock,
  DownloadCloud,
  Layers,
  Sparkles,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const UserManualModal: React.FC<Props> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadText = () => {
    const textContent = `================================================================================
ACCOUNTANT MIS PLATFORM - OFFICIAL USER OPERATIONAL MANUAL (2026 EDITION)
Complete Statutory Compliance & Accounting Practice Management System
================================================================================

TABLE OF CONTENTS:
1. Executive Overview & Practice Setup
2. Role Hierarchy & Access Matrix (Practice Manager, Co-Manager, Team Member)
3. Statutory Compliance Modules (GST, ITR, TDS, ROC, Bookkeeping, Audit)
4. 4-Stage Workflow & Kanban Compliance Pipeline
5. Auto-Recurring Statutory Task Generator Engine
6. Client Master Directory & Tax Profile Management
7. Document Repository & Remarks Audit Trail
8. Security, 6-Digit Email OTP Verification & 15-Day Account Recovery
9. Practice Data Backup & Physical Dossier Archiving

--------------------------------------------------------------------------------
1. EXECUTIVE OVERVIEW & PRACTICE SETUP
--------------------------------------------------------------------------------
Accountant MIS is a unified practice management platform designed specifically 
for Chartered Accountants, Tax Practitioners, and Accounting Firms in India. 
It automates multi-client recurring compliance cycles, eliminates missed deadlines, 
and provides a single source of truth for all statutory deliverables.

KEY HIGHLIGHTS:
- Zero-Confusion Workflows: Track returns across 4 standard stages.
- Multi-Client Pan-India Compliance: Scoped client records with GSTIN & PAN tags.
- Role-Based Governance: Granular permissions between Managers and Team Members.
- Real-time Audit Trail: Timestamped change log for every compliance status and document.

--------------------------------------------------------------------------------
2. ROLE HIERARCHY & ACCESS MATRIX
--------------------------------------------------------------------------------
The platform provides 3 distinct organizational roles:

A. 👑 PRACTICE MANAGER (Primary Administrator)
- Full authority over firm settings, master profile, and practice information.
- Full access to create, edit, reassign, and delete compliance tasks and clients.
- Exclusive authority for Final Sign-off ("Filed & Done") on statutory filings.
- Access to team workload analytics, audit logs, and isolated practice data backup.
- Authorized to initiate 15-day soft-deletion of practice firm with 6-digit OTP.

B. 🛡️ CO-MANAGER (Deputy Practice Lead)
- Full operational control over clients, compliance pipeline, and team tasks.
- Authority to assign tasks and approve filings to "Filed & Done".
- Access to practice data backup and team performance metrics.
- STRICT RESTRICTION: Cannot delete or deactivate the practice firm.

C. 👤 TEAM MEMBER (Staff / Associate Accountant)
- Focuses on day-to-day preparation, computation, and document collection.
- Can update tasks from "Pending Documents" to "In Progress" and submit for "Under Review".
- Can upload client invoices, challans, and draft computations.
- Adds timestamped internal remarks and client interaction logs.
- Cannot delete clients or approve tasks to final "Filed & Done" stage.

--------------------------------------------------------------------------------
3. STATUTORY COMPLIANCE SERVICES COVERED
--------------------------------------------------------------------------------
1. GST COMPLIANCE:
   - GSTR-1: Monthly/Quarterly outward supplies statement.
   - GSTR-3B: Monthly summary tax return with ITC claims.
   - GSTR-9 / 9C: Annual return and formal reconciliation statements.
   - CMP-08: Quarterly composition scheme tax statement.

2. INCOME TAX (ITR & TAX AUDITS):
   - ITR-1 to ITR-4: Individuals, HUFs, and Presumptive Business Returns.
   - ITR-5, ITR-6: Partnership Firms, LLPs, and Corporate Tax Returns.
   - ITR-7: Trusts, Societies, and Exempt Institutions.
   - Tax Audit 3CA/3CD: Statutory tax audit reports and annexures.

3. TDS / TCS COMPLIANCE:
   - 24Q (Salary TDS), 26Q (Non-salary domestic TDS), 27Q (Non-resident TDS).
   - Form 16 / 16A Certificate issuance and generation tracking.

4. ROC & CORPORATE SECRETARIAL:
   - AOC-4 (Financial Statements) & MGT-7 (Annual Return).
   - DIR-3 KYC (Director KYC verification) & DPT-3 (Deposits Return).

5. BOOKKEEPING & PERIODIC AUDITS:
   - Monthly bank reconciliations, ledger closures, and GST portal cross-matches.
   - Internal controls review, stock audits, and MIS dashboard presentations.

--------------------------------------------------------------------------------
4. 4-STAGE KANBAN COMPLIANCE PIPELINE
--------------------------------------------------------------------------------
Every compliance filing follows an airtight 4-stage pipeline:

Stage 1: PENDING DOCUMENTS
- Created automatically or manually. Awaits client invoices, bank statements, or OTP.
- Action: Send client reminders or attach preliminary records.

Stage 2: IN PROGRESS
- Team Member actively computes tax liabilities, verifies 2B vs Purchase Register,
  and prepares draft returns.

Stage 3: UNDER REVIEW / SIGN-OFF
- Filing draft prepared. Awaits review by Practice Manager or Co-Manager.
- Action: Quality checks, challan payment verification, and approval.

Stage 4: FILED & DONE (Manager Approved)
- Final return uploaded to government portal. ARN / Acknowledgement number recorded.
- Task locked as completed.

--------------------------------------------------------------------------------
5. AUTO-RECURRING STATUTORY TASK GENERATOR
--------------------------------------------------------------------------------
Never manually create recurring monthly or quarterly tasks again.
- Click "Auto-Generate" in the left navigation sidebar.
- Select the filing period (e.g. "AUG-2026" or "Q2-2026").
- The automated engine inspects all active client profiles and generates the 
  complete matrix of GSTR-1, GSTR-3B, TDS, and ITR tasks in under 1 second.

--------------------------------------------------------------------------------
6. SECURITY, EMAIL OTP & 15-DAY RECOVERY POLICY
--------------------------------------------------------------------------------
- Mandatory 6-Digit Email OTP:
  Practice Managers and team members verify their email using high-security 
  expiring OTPs before creating sensitive client profiles.
- 15-Day Soft-Delete Grace Period:
  If a Practice Manager initiates account or firm deletion, the firm is placed 
  in an archived recovery state for exactly 15 days.
- Auto-Recovery on Login:
  Signing in with valid credentials at any time within the 15-day window instantly 
  restores all firm records, clients, tasks, and team member logins.
- Team Member Access Protection:
  While a firm is soft-deleted, team member logins are blocked with a clear notice 
  to contact their Practice Manager.

--------------------------------------------------------------------------------
7. PRACTICE DATA BACKUP & OFFLINE DOSSIER
--------------------------------------------------------------------------------
- Practice Managers & Co-Managers can export an isolated, comprehensive data 
  backup of their firm from Settings -> Firm Profile -> Download Practice Backup.
- Available as a standardized JSON data archive or printable legal dossier 
  for physical recordkeeping and audit inspections.

================================================================================
Generated by Accountant MIS Platform. All rights reserved.
================================================================================`;

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Accountant_MIS_User_Manual_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]">
        {/* Header Bar */}
        <div className="px-6 py-4.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
                <span>Accountant MIS - User Operational Manual</span>
                <span className="text-[11px] font-mono font-bold bg-brand-600 text-white px-2 py-0.5 rounded-full">
                  v2.0 PDF
                </span>
              </h2>
              <p className="text-xs text-slate-400 font-medium">
                Comprehensive step-by-step guide for Practice Managers, Co-Managers & Team Members
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              title="Print or Save as PDF"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer border border-slate-700"
            >
              <Printer className="w-3.5 h-3.5 text-brand-400" />
              <span className="hidden sm:inline">Print / Save PDF</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadText}
              title="Download Text Handbook"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-black transition-all cursor-pointer shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download File</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ml-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Manual Content */}
        <div id="user-manual-print-area" className="p-6 sm:p-8 overflow-y-auto space-y-8 text-slate-800 text-sm leading-relaxed">
          {/* Cover / Title Banner */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-brand-950 text-white space-y-3 shadow-md">
            <div className="flex items-center gap-2 text-brand-400 text-xs font-extrabold uppercase tracking-widest">
              <Building2 className="w-4 h-4" />
              <span>Standard Operating Procedures & Feature Guide</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Chartered Accountant & Tax Practitioner Operational Manual
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed">
              This official manual details the complete architecture, compliance workflows, multi-client filing pipelines, team roles, and data protection policies of the Accountant MIS platform.
            </p>
            <div className="flex items-center gap-4 text-xs font-mono text-slate-400 pt-2 border-t border-slate-800/80 flex-wrap">
              <span>• Scoped for Indian Statutory Norms (GST, ITR, TDS, MCA)</span>
              <span>• Multi-tier Security Architecture</span>
              <span>• Zero Data Leakage Policy</span>
            </div>
          </div>

          {/* SECTION 1: Practice Hierarchy & Roles */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
              <Users className="w-5 h-5 text-brand-600" />
              <h3 className="text-lg font-black text-slate-900">1. Practice Organizational Roles & Access Control</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
                <div className="flex items-center gap-2 text-amber-900 font-black text-sm">
                  <Shield className="w-4 h-4 text-amber-600" />
                  <span>👑 Practice Manager (Admin)</span>
                </div>
                <p className="text-xs text-amber-950 font-medium leading-relaxed">
                  Principal Partner / Head of Practice. Full control over practice settings, client masters, task assignments, and final sign-offs. Authorized to initiate 15-day soft deletion with OTP.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                <div className="flex items-center gap-2 text-indigo-900 font-black text-sm">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  <span>🛡️ Co-Manager</span>
                </div>
                <p className="text-xs text-indigo-950 font-medium leading-relaxed">
                  Deputy Lead / Senior Manager. Has full power to manage clients, create tasks, and sign off returns as Filed & Done. Restricted from deleting the practice firm.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2">
                <div className="flex items-center gap-2 text-blue-900 font-black text-sm">
                  <Users className="w-4 h-4 text-blue-600" />
                  <span>👤 Team Member (Staff)</span>
                </div>
                <p className="text-xs text-blue-950 font-medium leading-relaxed">
                  Associate Accountant / Trainee. Prepares computations, reconciliations, attaches invoices and challans, updates task stages to Under Review, and adds notes.
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 2: Statutory Services Covered */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
              <FileCheck2 className="w-5 h-5 text-indigo-600" />
              <h3 className="text-lg font-black text-slate-900">2. Statutory Compliance Services Matrix</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Goods & Services Tax (GST)</span>
                </p>
                <p className="text-slate-600">GSTR-1, GSTR-3B, GSTR-9/9C Annual Filings, CMP-08 & ITC Reconciliations.</p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Income Tax & Tax Audit</span>
                </p>
                <p className="text-slate-600">ITR-1 through ITR-7, Form 3CA/3CD Tax Audits, Advance Tax & Capital Gains.</p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>TDS & TCS Withholding</span>
                </p>
                <p className="text-slate-600">Quarterly Form 24Q, 26Q, 27Q, Form 16 / 16A generation and Challan matching.</p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Corporate Affairs (ROC / MCA)</span>
                </p>
                <p className="text-slate-600">AOC-4 Financials, MGT-7 Annual Returns, DIR-3 KYC, DPT-3, and Statutory registers.</p>
              </div>
            </div>
          </div>

          {/* SECTION 3: 4-Stage Kanban Pipeline */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
              <KanbanSquare className="w-5 h-5 text-brand-600" />
              <h3 className="text-lg font-black text-slate-900">3. 4-Stage Kanban Compliance Pipeline</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-1">
                <span className="font-mono font-bold text-[10px] text-amber-800 bg-amber-200/80 px-2 py-0.5 rounded">STAGE 1</span>
                <h4 className="font-extrabold text-slate-900 text-sm">Pending Documents</h4>
                <p className="text-slate-600">Awaiting client bank statements, purchase data, sales registers, or OTP.</p>
              </div>

              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-1">
                <span className="font-mono font-bold text-[10px] text-blue-800 bg-blue-200/80 px-2 py-0.5 rounded">STAGE 2</span>
                <h4 className="font-extrabold text-slate-900 text-sm">In Progress</h4>
                <p className="text-slate-600">Staff actively computes tax calculations, audits ledgers, and prepares draft forms.</p>
              </div>

              <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200 space-y-1">
                <span className="font-mono font-bold text-[10px] text-purple-800 bg-purple-200/80 px-2 py-0.5 rounded">STAGE 3</span>
                <h4 className="font-extrabold text-slate-900 text-sm">Under Review</h4>
                <p className="text-slate-600">Draft return completed and submitted to Practice Manager / Co-Manager for review.</p>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-1">
                <span className="font-mono font-bold text-[10px] text-emerald-800 bg-emerald-200/80 px-2 py-0.5 rounded">STAGE 4</span>
                <h4 className="font-extrabold text-slate-900 text-sm">Filed & Done</h4>
                <p className="text-slate-600">Manager approves return, uploads to portal, and logs government ARN / Ack.</p>
              </div>
            </div>
          </div>

          {/* SECTION 4: Auto-Recurring Engine */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
              <CalendarSync className="w-5 h-5 text-indigo-600" />
              <h3 className="text-lg font-black text-slate-900">4. Auto-Recurring Compliance Engine</h3>
            </div>
            <p className="text-xs text-slate-600 font-medium">
              Eliminate repetitive manual task entry. With a single click on <strong>"Auto-Generate"</strong> in the sidebar, the system generates monthly and quarterly tasks for all active client firms tailored to their statutory tax categories.
            </p>
          </div>

          {/* SECTION 5: Security, OTP & 15-Day Soft-Delete Recovery */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
              <Lock className="w-5 h-5 text-brand-600" />
              <h3 className="text-lg font-black text-slate-900">5. Security, Email OTP & 15-Day Recovery Policy</h3>
            </div>

            <div className="space-y-2.5 text-xs text-slate-700 bg-slate-50 p-5 rounded-2xl border border-slate-200">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">Mandatory Email OTP Verification:</strong> Practice accounts require 6-digit OTP confirmation to ensure authentic contact details before client onboarding.
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">15-Day Soft Deletion Recovery:</strong> If a Practice Manager deletes their firm, all client data, tasks, and accounts are placed in an archived 15-day recovery state.
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">1-Click Login Recovery:</strong> Signing in with your registered email and password anytime within 15 days automatically recovers the entire practice firm and all team members.
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 6: Practice Data Backup & Dossier */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
              <DownloadCloud className="w-5 h-5 text-indigo-600" />
              <h3 className="text-lg font-black text-slate-900">6. Practice Data Backup & Offline Archiving</h3>
            </div>
            <p className="text-xs text-slate-600 font-medium">
              Practice Managers and Co-Managers can generate complete offline backups of their practice records anytime from <strong>Practice Settings</strong>. Backups are exported as standardized JSON archives or printable legal compliance dossiers.
            </p>
          </div>

          {/* Footer Note */}
          <div className="p-4 rounded-2xl bg-brand-50/70 border border-brand-200 text-brand-900 text-xs font-semibold flex items-center justify-between flex-wrap gap-2">
            <span>© 2026 Accountant MIS Platform. All rights reserved.</span>
            <span>Designed for Chartered Accountants & Tax Professionals</span>
          </div>
        </div>
      </div>
    </div>
  );
};
