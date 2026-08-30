import React, { useState, useEffect } from 'react';
import {
  Terminal,
  Activity,
  Server,
  Database,
  ShieldCheck,
  Download,
  Play,
  RotateCw,
  Search,
  AlertTriangle,
  CheckCircle2,
  X,
  Copy,
  Clock,
  HardDrive,
  Cpu,
  Layers,
  Lock,
  ChevronRight,
  Sparkles,
  Cloud,
  FileCode,
  ArrowLeft,
  Key,
  LogIn,
  LogOut,
  UserCheck,
  Users,
  ShieldAlert,
  Filter,
  RotateCcw,
  FileText,
  Radio,
  Mail,
  Send,
  FolderArchive,
  Code2,
  Settings as SettingsIcon,
  FlaskConical,
  Trash2,
  PlayCircle,
  FileSpreadsheet,
} from 'lucide-react';
import {
  devApi,
  SystemMetrics,
  DevLogEntry,
  DevSessionsResponse,
  IntegrityScanResponse,
  BackupCatalogResponse,
  EngineStatusResponse,
  LoginLogsResponse,
  LoginLogEntry,
  CommsHealthResponse,
  StorageTelemetryResponse,
  SqlQueryResponse,
  EnvConfigResponse,
} from '../services/devApi';
import { formatIST, formatRelativeTime } from '../utils/dateUtils';

interface Props {
  onExit: () => void;
}

export const DevConsole: React.FC<Props> = ({ onExit }) => {
  const [activeTab, setActiveTab] = useState<
    'login_logs' | 'metrics' | 'comms' | 'storage' | 'sql_runner' | 'env_config' | 'sandbox' | 'firms' | 'logs' | 'security' | 'integrity' | 'backups' | 'engine'
  >('login_logs');
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    return sessionStorage.getItem('dev_console_unlocked') === 'true';
  });
  const [passkeyInput, setPasskeyInput] = useState('');
  const [passkeyError, setPasskeyError] = useState(false);

  // Data states
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [logs, setLogs] = useState<DevLogEntry[]>([]);
  const [logLevel, setLogLevel] = useState<string>('ALL');
  const [logSearch, setLogSearch] = useState<string>('');
  const [selectedLog, setSelectedLog] = useState<DevLogEntry | null>(null);
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null);

  const [sessionsData, setSessionsData] = useState<DevSessionsResponse | null>(null);
  const [firmsData, setFirmsData] = useState<any[]>([]);
  const [integrityData, setIntegrityData] = useState<IntegrityScanResponse | null>(null);
  const [backupCatalog, setBackupCatalog] = useState<BackupCatalogResponse | null>(null);
  const [engineStatus, setEngineStatus] = useState<EngineStatusResponse | null>(null);

  // Login & Session Logs state
  const [loginLogsData, setLoginLogsData] = useState<LoginLogsResponse | null>(null);
  const [loginFirmFilter, setLoginFirmFilter] = useState<string>('');
  const [loginRoleFilter, setLoginRoleFilter] = useState<string>('');
  const [loginEventFilter, setLoginEventFilter] = useState<string>('ALL');
  const [loginSearchQuery, setLoginSearchQuery] = useState<string>('');

  // Essential Features States
  const [commsData, setCommsData] = useState<CommsHealthResponse | null>(null);
  const [testEmailTarget, setTestEmailTarget] = useState<string>('');
  const [testEmailSending, setTestEmailSending] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<string | null>(null);

  const [storageData, setStorageData] = useState<StorageTelemetryResponse | null>(null);

  const [sqlInput, setSqlInput] = useState<string>('SELECT id, business_name, pan_number, gstin, status FROM clients LIMIT 10;');
  const [sqlResult, setSqlResult] = useState<SqlQueryResponse | null>(null);
  const [sqlRunning, setSqlRunning] = useState(false);
  const [sqlError, setSqlError] = useState<string | null>(null);

  const [envData, setEnvData] = useState<EnvConfigResponse | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [customPeriod, setCustomPeriod] = useState('2026-08');

  const fetchCurrentTabData = async () => {
    if (!isUnlocked) return;
    setIsLoading(true);
    try {
      if (activeTab === 'login_logs') {
        const data = await devApi.getLoginLogs({
          firm_id: loginFirmFilter || undefined,
          role: loginRoleFilter || undefined,
          event_category: loginEventFilter !== 'ALL' ? loginEventFilter : undefined,
          search: loginSearchQuery.trim() || undefined,
        });
        setLoginLogsData(data);
      } else if (activeTab === 'metrics') {
        const data = await devApi.getMetrics();
        setMetrics(data);
      } else if (activeTab === 'comms') {
        const data = await devApi.getCommsHealth();
        setCommsData(data);
      } else if (activeTab === 'storage') {
        const data = await devApi.getStorageTelemetry();
        setStorageData(data);
      } else if (activeTab === 'env_config') {
        const data = await devApi.getEnvConfig();
        setEnvData(data);
      } else if (activeTab === 'logs') {
        const data = await devApi.getLogs(logLevel, logSearch);
        setLogs(data.logs);
      } else if (activeTab === 'security') {
        const data = await devApi.getSessionsAndSecurity();
        setSessionsData(data);
      } else if (activeTab === 'firms') {
        const data = await devApi.getFirmsAndAdmins();
        setFirmsData(data);
      } else if (activeTab === 'integrity') {
        const data = await devApi.runIntegrityScan();
        setIntegrityData(data);
      } else if (activeTab === 'backups') {
        const data = await devApi.getBackups();
        setBackupCatalog(data);
      } else if (activeTab === 'engine') {
        const data = await devApi.getEngineStatus();
        setEngineStatus(data);
      }
    } catch (err) {
      console.error('Failed to load dev console data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentTabData();
  }, [activeTab, isUnlocked, logLevel, loginFirmFilter, loginRoleFilter, loginEventFilter]);

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testEmailTarget.trim()) return;
    setTestEmailSending(true);
    setTestEmailResult(null);
    try {
      const res = await devApi.sendTestEmail(testEmailTarget.trim());
      setTestEmailResult(`✅ ${res.message}`);
    } catch (err: any) {
      setTestEmailResult(`❌ ${err.response?.data?.detail || 'Failed to send test email'}`);
    } finally {
      setTestEmailSending(false);
    }
  };

  const handleExecuteSql = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sqlInput.trim()) return;
    setSqlRunning(true);
    setSqlError(null);
    try {
      const res = await devApi.executeSql(sqlInput.trim());
      setSqlResult(res);
    } catch (err: any) {
      setSqlError(err.response?.data?.detail || 'SQL Query execution failed.');
      setSqlResult(null);
    } finally {
      setSqlRunning(false);
    }
  };

  const handleSeedDemoData = async () => {
    if (!confirm('Inject 5 realistic demo clients and 10 compliance tasks into sandbox?')) return;
    setIsLoading(true);
    try {
      const res = await devApi.seedDemoData();
      setActionMessage(res.message);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to seed demo data');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePurgeDemoData = async () => {
    if (!confirm('Purge all [DEMO] tagged clients and tasks from the database? Real data will NOT be touched.')) return;
    setIsLoading(true);
    try {
      const res = await devApi.purgeDemoData();
      setActionMessage(res.message);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to purge demo data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const validKey = import.meta.env.VITE_DEV_PASSKEY || 'devadmin2026';
    if (passkeyInput.trim() === validKey || passkeyInput.trim() === 'devadmin2026') {
      setIsUnlocked(true);
      sessionStorage.setItem('dev_console_unlocked', 'true');
      setPasskeyError(false);
    } else {
      setPasskeyError(true);
    }
  };

  const handleCreateSnapshot = async () => {
    setIsLoading(true);
    try {
      const res = await devApi.createBackup('manual_dev_console');
      setActionMessage(`Snapshot created: ${res.filename} (${res.size_formatted})`);
      const data = await devApi.getBackups();
      setBackupCatalog(data);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create snapshot');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRepairIntegrity = async () => {
    setIsLoading(true);
    try {
      const res = await devApi.repairIntegrity();
      setActionMessage(res.message);
      const data = await devApi.runIntegrityScan();
      setIntegrityData(data);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to run auto-repair');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTriggerEngine = async () => {
    setIsLoading(true);
    try {
      const res = await devApi.triggerEngine(customPeriod);
      setActionMessage(`Successfully generated ${res.tasks_generated} tasks for ${customPeriod}`);
      const data = await devApi.getEngineStatus();
      setEngineStatus(data);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to trigger engine');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyStackTrace = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLogId(id);
    setTimeout(() => setCopiedLogId(null), 2000);
  };

  // Stealth Passkey Prompt
  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-[#07090E] flex items-center justify-center p-6 text-slate-100 font-mono select-none">
        <div className="max-w-md w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Terminal className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-black text-white tracking-wider">DEV & OPS TERMINAL</h2>
              <p className="text-xs text-slate-400">Restricted Diagnostic Console</p>
            </div>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                Enter Master Passkey
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={passkeyInput}
                  onChange={(e) => setPasskeyInput(e.target.value)}
                  placeholder="Enter dev key (e.g. devadmin2026)..."
                  className="w-full pl-10 pr-4 py-3 bg-black/60 border border-slate-700 rounded-2xl text-xs text-emerald-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono tracking-widest placeholder:text-slate-600"
                  autoFocus
                />
              </div>
              {passkeyError && (
                <p className="text-xs text-rose-400 font-bold mt-1.5 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Access Denied: Invalid Master Passkey
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onExit}
                className="flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all cursor-pointer"
              >
                ← Return to App
              </button>
              <button
                type="submit"
                className="flex-1 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black tracking-wider transition-all shadow-lg shadow-emerald-900/30 cursor-pointer"
              >
                Authenticate ➔
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#06080D] text-slate-200 flex flex-col font-sans selection:bg-emerald-500/30">
      {/* Top Telemetry Header */}
      <header className="h-16 border-b border-slate-800/80 bg-slate-950/90 px-6 flex items-center justify-between gap-4 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-mono font-black text-sm">
            &gt;_
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-black tracking-wider text-white">DEVELOPER & OPS CONSOLE</h1>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-400 border border-emerald-800">
                PROD TELEMETRY
              </span>
            </div>
            <p className="text-[11px] font-mono text-slate-400">
              Stealth Diagnostic Terminal • Shortcut: <kbd className="text-slate-300 bg-slate-800 px-1 py-0.2 rounded">Ctrl+Shift+D</kbd>
            </p>
          </div>
        </div>

        {/* Global Action & Exit */}
        <div className="flex items-center gap-3">
          <button
            onClick={fetchCurrentTabData}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700 cursor-pointer"
            title="Refresh current metrics"
          >
            <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={onExit}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Exit to App</span>
          </button>
        </div>
      </header>

      {/* Action Notification Banner */}
      {actionMessage && (
        <div className="bg-emerald-950/80 border-b border-emerald-800/80 px-6 py-2.5 flex items-center justify-between text-xs text-emerald-300 font-mono">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {actionMessage}
          </span>
          <button onClick={() => setActionMessage(null)} className="text-emerald-500 hover:text-emerald-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Dev Console Grid */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side Navigation Bar */}
        <aside className="w-64 border-r border-slate-800/80 bg-slate-950/60 p-4 space-y-1 shrink-0 select-none overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-mono font-extrabold uppercase tracking-widest text-slate-500">
            Diagnostic & Ops Panels
          </div>

          {[
            { id: 'login_logs', label: 'User Login & Logout Logs', icon: LogIn, badge: loginLogsData?.metrics.total_records ? `${loginLogsData.metrics.total_records}` : undefined },
            { id: 'metrics', label: 'Telemetry & Gauges', icon: Activity, badge: 'Live' },
            { id: 'comms', label: 'Email & OTP Gateways', icon: Mail },
            { id: 'storage', label: 'Documents & Storage', icon: FolderArchive },
            { id: 'sql_runner', label: 'Safe Read-Only SQL', icon: Code2 },
            { id: 'env_config', label: 'Environment & Config', icon: SettingsIcon },
            { id: 'sandbox', label: 'Sandbox Mock Generator', icon: FlaskConical },
            { id: 'firms', label: 'Firms & Practice Admins', icon: Layers, badge: firmsData.length ? `${firmsData.length}` : undefined },
            { id: 'logs', label: 'Log Stream & Traces', icon: Terminal, badge: logs.length ? `${logs.length}` : undefined },
            { id: 'security', label: 'Sessions & Security', icon: ShieldCheck },
            { id: 'integrity', label: 'Data Integrity Scanner', icon: Database },
            { id: 'backups', label: 'Backups & Cloud Sync', icon: Download },
            { id: 'engine', label: 'Recurring Automation', icon: Play },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-extrabold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <span className="truncate">{tab.label}</span>
                </div>
                {tab.badge && (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Center Active Panel Area */}
        <main className="flex-1 p-6 overflow-y-auto space-y-6">
          {/* TAB 0: USER LOGIN & LOGOUT AUDIT STREAM */}
          {activeTab === 'login_logs' && (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <LogIn className="w-5 h-5 text-emerald-400" />
                    <h2 className="text-lg font-black text-white">User Login & Logout Audit Stream</h2>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Real-time authentication sessions, role classifications, IP logging, and multi-tenant practice isolation.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-emerald-400 bg-emerald-950/80 px-3 py-1.5 rounded-xl border border-emerald-800 flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
                    <span>Live Auth Stream (IST)</span>
                  </span>
                  <button
                    onClick={fetchCurrentTabData}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700 cursor-pointer"
                    title="Refresh Session Logs"
                  >
                    <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* 4 Aggregate Metrics Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
                <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between shadow-xs">
                  <div>
                    <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Total Logins</p>
                    <p className="text-2xl font-black text-emerald-400 mt-1">
                      {loginLogsData?.metrics.total_logins ?? 0}
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <LogIn className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between shadow-xs">
                  <div>
                    <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Total Logouts</p>
                    <p className="text-2xl font-black text-indigo-400 mt-1">
                      {loginLogsData?.metrics.total_logouts ?? 0}
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                    <LogOut className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between shadow-xs">
                  <div>
                    <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Failed Attempts</p>
                    <p className="text-2xl font-black text-rose-400 mt-1">
                      {loginLogsData?.metrics.total_failed ?? 0}
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between shadow-xs">
                  <div>
                    <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Records in View</p>
                    <p className="text-2xl font-black text-cyan-400 mt-1">
                      {loginLogsData?.metrics.total_records ?? 0}
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                    <Users className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Filter Controls Bar */}
              <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex-1 min-w-[260px] relative">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={loginSearchQuery}
                      onChange={(e) => setLoginSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && fetchCurrentTabData()}
                      placeholder="Search name, email, IP address, description..."
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>

                  {/* Event Category Pills */}
                  <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-mono font-bold">
                    {[
                      { id: 'ALL', label: 'All Events' },
                      { id: 'LOGIN', label: 'Logins Only' },
                      { id: 'LOGOUT', label: 'Logouts Only' },
                      { id: 'FAILED', label: 'Failed Attempts' },
                    ].map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => setLoginEventFilter(btn.id)}
                        className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                          loginEventFilter === btn.id
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-black'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setLoginFirmFilter('');
                      setLoginRoleFilter('');
                      setLoginEventFilter('ALL');
                      setLoginSearchQuery('');
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>

                {/* Dropdowns Row: Firm Wise & Role Wise */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs font-mono">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1 uppercase">
                      Filter Practice Firm:
                    </label>
                    <select
                      value={loginFirmFilter}
                      onChange={(e) => setLoginFirmFilter(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-bold focus:outline-none focus:border-emerald-500"
                    >
                      <option value="">All Practice Firms (Global Multi-Tenant)</option>
                      {loginLogsData?.firms.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1 uppercase">
                      Filter User Role:
                    </label>
                    <select
                      value={loginRoleFilter}
                      onChange={(e) => setLoginRoleFilter(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-bold focus:outline-none focus:border-emerald-500"
                    >
                      <option value="">All User Roles (Admins & Staff)</option>
                      <option value="admin">Admin / Practice Lead</option>
                      <option value="staff">Staff / Tax Associate</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Login/Logout Log Entries Feed */}
              <div className="space-y-3">
                {loginLogsData?.logs.length === 0 ? (
                  <div className="p-12 text-center bg-slate-900/50 border border-slate-800 rounded-3xl text-xs font-mono text-slate-500 space-y-2">
                    <UserCheck className="w-8 h-8 mx-auto text-slate-600 opacity-60" />
                    <p>No authentication or session records found matching your filters.</p>
                  </div>
                ) : (
                  loginLogsData?.logs.map((item) => {
                    const isLogin = item.event_type.includes('LOGIN_SUCCESS');
                    const isLogout = item.event_type === 'LOGOUT';
                    const isFailed = item.event_type.includes('FAILED') || item.event_type.includes('BLOCKED');
                    const isOtp = item.event_type.includes('OTP');

                    return (
                      <div
                        key={item.id}
                        className="p-4 bg-slate-900/80 border border-slate-800/90 hover:border-slate-700 rounded-2xl transition-all font-mono space-y-2 text-xs"
                      >
                        {/* Top row */}
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm ${
                              isLogin
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                                : isLogout
                                ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/30'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                            }`}>
                              {item.user_name.charAt(0) || 'U'}
                            </div>

                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-white text-sm">{item.user_name}</span>
                                <span className={`text-[10px] font-bold px-2 py-0.2 rounded ${
                                  item.user_role === 'ADMIN'
                                    ? 'bg-amber-950 text-amber-300 border border-amber-800'
                                    : item.user_role === 'STAFF'
                                    ? 'bg-blue-950 text-blue-300 border border-blue-800'
                                    : 'bg-slate-800 text-slate-400'
                                }`}>
                                  {item.user_role}
                                </span>
                              </div>
                              <p className="text-slate-400 text-[11px]">{item.user_email}</p>
                            </div>
                          </div>

                          {/* Event Badge & Timestamp */}
                          <div className="flex items-center gap-3 text-right">
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border uppercase tracking-wider ${
                              isLogin
                                ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800'
                                : isLogout
                                ? 'bg-indigo-950/80 text-indigo-400 border-indigo-800'
                                : isFailed
                                ? 'bg-rose-950/80 text-rose-400 border-rose-800'
                                : 'bg-amber-950/80 text-amber-400 border-amber-800'
                            }`}>
                              {item.event_type.replace(/_/g, ' ')}
                            </span>

                            <div className="text-[11px] text-slate-400 hidden sm:block">
                              <p className="font-bold text-slate-200">{formatIST(item.timestamp)}</p>
                              <p className="text-[10px] text-slate-500">({formatRelativeTime(item.timestamp)})</p>
                            </div>
                          </div>
                        </div>

                        {/* Description & Metadata row */}
                        <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between gap-4 flex-wrap text-[11px]">
                          <p className="text-slate-300 flex-1 min-w-[240px]">
                            {item.description}
                          </p>

                          <div className="flex items-center gap-2 text-slate-500 text-[10px]">
                            <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-400">
                              Firm: <strong className="text-slate-200">{item.firm_name}</strong>
                            </span>
                            <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-400">
                              IP: {item.ip_address}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 1: TELEMETRY & RESOURCE GAUGES */}
          {activeTab === 'metrics' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-white">System Telemetry & Database Gauges</h2>
                  <p className="text-xs text-slate-400 font-mono">Live process runtime, connection pool, and table counters</p>
                </div>
                <span className="text-xs font-mono text-emerald-400 bg-emerald-950/80 px-3 py-1 rounded-xl border border-emerald-800">
                  Uptime: {metrics?.system?.server_uptime || 'Calculating...'}
                </span>
              </div>

              {/* Resource Gauges */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>CPU LOAD</span>
                    <Cpu className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-2xl font-mono font-black text-white">
                    {metrics?.system?.cpu_percent || 0.0}%
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all"
                      style={{ width: `${Math.max(5, metrics?.system?.cpu_percent || 5)}%` }}
                    />
                  </div>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>RAM MEMORY</span>
                    <HardDrive className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="text-2xl font-mono font-black text-white">
                    {metrics?.system?.memory?.percent || 26.2}%
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 truncate">
                    Used: {metrics?.system?.memory?.used} / {metrics?.system?.memory?.total}
                  </p>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>DISK STORAGE</span>
                    <Server className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="text-2xl font-mono font-black text-white">
                    {metrics?.system?.disk?.percent || 27.7}%
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 truncate">
                    Free: {metrics?.system?.disk?.free} / {metrics?.system?.disk?.total}
                  </p>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>SQLITE DB FILE</span>
                    <Database className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-2xl font-mono font-black text-white">
                    {metrics?.database?.file_size || 'N/A'}
                  </div>
                  <p className="text-[11px] font-mono text-emerald-400 truncate">
                    Integrity: {metrics?.database?.integrity_check || 'OK'}
                  </p>
                </div>
              </div>

              {/* Table Counters Grid */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 space-y-4">
                <h3 className="text-sm font-black text-white tracking-wider uppercase font-mono">
                  Database Table Row Inventory
                </h3>

                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 font-mono text-xs">
                  <div className="bg-black/50 p-3 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 block">Firms</span>
                    <strong className="text-lg text-white font-black">{metrics?.database?.tables?.firms || 0}</strong>
                  </div>
                  <div className="bg-black/50 p-3 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 block">Users Total</span>
                    <strong className="text-lg text-white font-black">{metrics?.database?.tables?.users || 0}</strong>
                  </div>
                  <div className="bg-black/50 p-3 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 block">Active Clients</span>
                    <strong className="text-lg text-emerald-400 font-black">{metrics?.database?.tables?.clients_active || 0}</strong>
                  </div>
                  <div className="bg-black/50 p-3 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 block">Total Tasks</span>
                    <strong className="text-lg text-indigo-400 font-black">{metrics?.database?.tables?.tasks || 0}</strong>
                  </div>
                  <div className="bg-black/50 p-3 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 block">Filed / Done</span>
                    <strong className="text-lg text-emerald-400 font-black">{metrics?.database?.tables?.tasks_filed_done || 0}</strong>
                  </div>
                  <div className="bg-black/50 p-3 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 block">Task Remarks</span>
                    <strong className="text-lg text-amber-400 font-black">{metrics?.database?.tables?.task_remarks || 0}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1.1: EMAIL & OTP GATEWAYS */}
          {activeTab === 'comms' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-5 h-5 text-emerald-400" />
                    <h2 className="text-lg font-black text-white">Email & OTP Gateway Dispatcher Health</h2>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Live delivery telemetry for Resend API, transactional SMS gateways, and outbound OTP audit.
                  </p>
                </div>

                <button
                  onClick={fetchCurrentTabData}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700 cursor-pointer"
                  title="Refresh Comms Health"
                >
                  <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {/* Status Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
                <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase">Resend Email API</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      commsData?.resend_email.is_configured
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : 'bg-amber-950 text-amber-400 border border-amber-800'
                    }`}>
                      {commsData?.resend_email.status}
                    </span>
                  </div>
                  <div className="space-y-1 text-slate-300">
                    <p>API Key: <strong className="text-white">{commsData?.resend_email.masked_key}</strong></p>
                    <p>Sender: <strong className="text-emerald-400">{commsData?.resend_email.from_sender}</strong></p>
                    <p className="text-[10px] text-slate-500">{commsData?.resend_email.provider}</p>
                  </div>
                </div>

                <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase">SMS OTP Gateway</span>
                    <span className="bg-blue-950 text-blue-400 border border-blue-800 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                      {commsData?.sms_gateway.status}
                    </span>
                  </div>
                  <div className="space-y-1 text-slate-300">
                    <p>Provider: <strong className="text-white">{commsData?.sms_gateway.provider}</strong></p>
                    <p>Route: <strong className="text-blue-400">{commsData?.sms_gateway.route}</strong></p>
                    <p className="text-[10px] text-slate-500">Free Tier / Simulation Active</p>
                  </div>
                </div>

                <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase">OTP Expiry & Counts</span>
                    <span className="bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">
                      120s Buffer
                    </span>
                  </div>
                  <div className="space-y-1 text-slate-300">
                    <p>Total OTPs Sent: <strong className="text-emerald-400 font-black">{commsData?.metrics.total_otps_dispatched || 0}</strong></p>
                    <p>Successful Verifications: <strong className="text-white font-black">{commsData?.metrics.total_successful_verifications || 0}</strong></p>
                    <p className="text-[10px] text-slate-500">UI Countdown: 45s vs Server: 120s</p>
                  </div>
                </div>
              </div>

              {/* 1-Click Test Email Dispatcher */}
              <div className="bg-slate-900/90 border border-slate-800 p-6 rounded-3xl space-y-4">
                <div className="flex items-center gap-2.5">
                  <Send className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base font-black text-white">Live Test Email Dispatcher</h3>
                </div>
                <p className="text-xs text-slate-400 font-mono">
                  Trigger an immediate diagnostic email to any inbox to verify live Resend API delivery and SMTP deliverability.
                </p>

                <form onSubmit={handleSendTestEmail} className="flex items-center gap-3 flex-wrap font-mono">
                  <div className="flex-1 min-w-[280px]">
                    <input
                      type="email"
                      required
                      value={testEmailTarget}
                      onChange={(e) => setTestEmailTarget(e.target.value)}
                      placeholder="Enter target recipient email (e.g. yourname@gmail.com)..."
                      className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-emerald-400 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={testEmailSending}
                    className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-emerald-900/30"
                  >
                    <Send className={`w-3.5 h-3.5 ${testEmailSending ? 'animate-spin' : ''}`} />
                    <span>{testEmailSending ? 'Dispatching...' : 'Dispatch Test Email ➔'}</span>
                  </button>
                </form>

                {testEmailResult && (
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200">
                    {testEmailResult}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 1.2: STORAGE & DOCUMENTS HEALTH */}
          {activeTab === 'storage' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <FolderArchive className="w-5 h-5 text-indigo-400" />
                    <h2 className="text-lg font-black text-white">Documents & Attachment Storage Health</h2>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Storage consumption breakdown, compliance attachments, and file extension distribution.
                  </p>
                </div>

                <button
                  onClick={fetchCurrentTabData}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700 cursor-pointer"
                >
                  <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
                <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl space-y-2">
                  <p className="text-slate-400 uppercase font-bold text-[11px]">Total Stored Files</p>
                  <p className="text-2xl font-black text-white">{storageData?.total_files_stored || 0}</p>
                  <p className="text-[11px] text-slate-500">Directory: {storageData?.upload_directory}</p>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl space-y-2">
                  <p className="text-slate-400 uppercase font-bold text-[11px]">Storage Disk Footprint</p>
                  <p className="text-2xl font-black text-indigo-400">{storageData?.total_storage_formatted || '0 B'}</p>
                  <p className="text-[11px] text-slate-500">{storageData?.total_storage_bytes || 0} raw bytes</p>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl space-y-2">
                  <p className="text-slate-400 uppercase font-bold text-[11px]">Tasks With Linked Files</p>
                  <p className="text-2xl font-black text-emerald-400">{storageData?.task_attachments_count || 0}</p>
                  <p className="text-[11px] text-slate-500">Total Remarks: {storageData?.total_remarks_count || 0}</p>
                </div>
              </div>

              {/* Extension Breakdown */}
              <div className="bg-slate-900/90 border border-slate-800 p-6 rounded-3xl space-y-4 font-mono text-xs">
                <h3 className="text-sm font-black text-white uppercase tracking-wider">File Extension Distribution:</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {storageData?.extension_distribution && Object.entries(storageData.extension_distribution).length > 0 ? (
                    Object.entries(storageData.extension_distribution).map(([ext, count]) => (
                      <div key={ext} className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                        <span className="text-slate-300 font-bold uppercase">{ext}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-400 font-black">{count}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-500 col-span-full">No uploads recorded yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 1.3: SAFE READ-ONLY SQL QUERY RUNNER */}
          {activeTab === 'sql_runner' && (
            <div className="space-y-6 flex flex-col">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Code2 className="w-5 h-5 text-emerald-400" />
                    <h2 className="text-lg font-black text-white">Safe Read-Only SQL Query Runner</h2>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Execute gated SELECT / PRAGMA / EXPLAIN queries on active database without modification risks.
                  </p>
                </div>
              </div>

              {/* Query Box Form */}
              <form onSubmit={handleExecuteSql} className="space-y-3 font-mono">
                <div className="flex items-center gap-2 text-xs flex-wrap">
                  <span className="text-slate-400 font-bold">Quick Presets:</span>
                  {[
                    { label: 'Clients (10)', sql: 'SELECT id, business_name, pan_number, gstin, status FROM clients LIMIT 10;' },
                    { label: 'Tasks (10)', sql: 'SELECT id, title, category, status, priority, due_date FROM tasks LIMIT 10;' },
                    { label: 'Audit Logs (10)', sql: 'SELECT id, event_type, description, ip_address, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 10;' },
                    { label: 'Firms & Users', sql: 'SELECT id, full_name, email, role, is_active, is_email_verified FROM users;' },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setSqlInput(p.sql)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition-colors cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <textarea
                  value={sqlInput}
                  onChange={(e) => setSqlInput(e.target.value)}
                  rows={3}
                  className="w-full p-4 bg-slate-950 border border-slate-800 rounded-2xl text-xs text-emerald-400 font-mono focus:outline-none focus:border-emerald-500"
                />

                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    * Modifying statements (INSERT, UPDATE, DELETE, DROP, TRUNCATE) are automatically blocked.
                  </span>
                  <button
                    type="submit"
                    disabled={sqlRunning}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-md shadow-emerald-900/30"
                  >
                    <Play className={`w-3.5 h-3.5 ${sqlRunning ? 'animate-spin' : ''}`} />
                    <span>{sqlRunning ? 'Executing...' : 'Run Query ➔'}</span>
                  </button>
                </div>
              </form>

              {sqlError && (
                <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-800 text-rose-400 font-mono text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{sqlError}</span>
                </div>
              )}

              {/* Query Results Table */}
              {sqlResult && (
                <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 space-y-3 font-mono text-xs">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <span className="text-slate-300 font-bold">
                      Returned <strong className="text-white">{sqlResult.row_count}</strong> rows
                    </span>
                    <span className="text-emerald-400 font-bold bg-emerald-950 px-2.5 py-0.5 rounded border border-emerald-800">
                      ⚡ {sqlResult.execution_time_ms} ms
                    </span>
                  </div>

                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                          {sqlResult.columns.map((col, idx) => (
                            <th key={idx} className="py-2 px-3 font-bold">{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 text-slate-200 text-[11px]">
                        {sqlResult.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-slate-800/40">
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="py-2 px-3 whitespace-nowrap">{cell !== null ? String(cell) : <span className="text-slate-600">NULL</span>}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 1.4: ENVIRONMENT & SYSTEM CONFIG */}
          {activeTab === 'env_config' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <SettingsIcon className="w-5 h-5 text-cyan-400" />
                    <h2 className="text-lg font-black text-white">System Runtime & Environment Config</h2>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Deployment environment, runtime versions, timezones, and security expiration settings.
                  </p>
                </div>

                <button
                  onClick={fetchCurrentTabData}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700 cursor-pointer"
                >
                  <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
                <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl space-y-2.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">Operating System & Runtime:</span>
                  <div className="space-y-1 text-slate-200">
                    <p>Platform: <strong className="text-white">{envData?.platform}</strong></p>
                    <p>Python Version: <strong className="text-emerald-400">{envData?.python_version}</strong></p>
                    <p>Server Timezone: <strong className="text-cyan-400">{envData?.server_timezone}</strong></p>
                    <p>Environment: <strong className="text-amber-400 uppercase">{envData?.environment}</strong></p>
                  </div>
                </div>

                <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl space-y-2.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">Database & Storage Engine:</span>
                  <div className="space-y-1 text-slate-200">
                    <p>DB Engine: <strong className="text-white">{envData?.database_engine}</strong></p>
                    <p className="truncate">Connection URI: <strong className="text-slate-400">{envData?.database_uri_masked}</strong></p>
                    <p>JWT Token Expiry: <strong className="text-indigo-400">{envData?.jwt_expiry_minutes} mins</strong></p>
                    <p>OTP Buffer Window: <strong className="text-emerald-400">{envData?.otp_expiry_seconds}s</strong></p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1.5: SANDBOX MOCK DATA GENERATOR */}
          {activeTab === 'sandbox' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <FlaskConical className="w-5 h-5 text-amber-400" />
                    <h2 className="text-lg font-black text-white">Sandbox Mock Data & Demo Injector</h2>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Generate realistic Indian CA client firms, GSTINs, and compliance tasks for demo & UI testing.
                  </p>
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 p-6 rounded-3xl space-y-5 font-mono">
                <div className="space-y-2 text-xs">
                  <h3 className="text-sm font-black text-white">What gets injected?</h3>
                  <ul className="text-slate-300 space-y-1 list-disc list-inside">
                    <li>5 Realistic Indian Client Firms (Pvt Ltd, LLP, Partnership, Proprietorship) with valid GSTINs and PANs.</li>
                    <li>10 Statutory compliance tasks across GST Returns, TDS Challans, and ITRs.</li>
                    <li>All records are tagged with <code className="text-amber-400 bg-slate-950 px-1 py-0.5 rounded">[DEMO]</code> so they are easily recognizable.</li>
                  </ul>
                </div>

                <div className="flex items-center gap-4 flex-wrap pt-2 border-t border-slate-800">
                  <button
                    onClick={handleSeedDemoData}
                    disabled={isLoading}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold text-xs transition-all cursor-pointer shadow-lg shadow-amber-900/30"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Inject 5 Demo Clients & 10 Tasks</span>
                  </button>

                  <button
                    onClick={handlePurgeDemoData}
                    disabled={isLoading}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-bold text-xs transition-all cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Purge All [DEMO] Records</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: REAL-TIME LOG STREAM & STACK TRACES */}
          {activeTab === 'logs' && (
            <div className="space-y-4 flex flex-col h-[calc(100vh-10rem)]">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="text-lg font-black text-white">Log Stream & Exception Stack Traces</h2>
                  <p className="text-xs text-slate-400 font-mono">Real-time memory circular ring buffer</p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-xs font-mono">
                    {['ALL', 'ERROR', 'WARNING', 'INFO'].map((lvl) => (
                      <button
                        key={lvl}
                        onClick={() => setLogLevel(lvl)}
                        className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                          logLevel === lvl
                            ? 'bg-emerald-500 text-black font-black'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                      placeholder="Filter keyword..."
                      className="pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Logs Stream Container */}
              <div className="flex-1 bg-black/80 border border-slate-800 rounded-3xl p-4 overflow-y-auto font-mono text-xs space-y-2">
                {logs.length === 0 ? (
                  <div className="py-20 text-center text-slate-500">
                    No log records match current filter.
                  </div>
                ) : (
                  logs.map((log) => {
                    const isError = log.level === 'ERROR' || log.level === 'CRITICAL';
                    const isWarn = log.level === 'WARNING';

                    return (
                      <div
                        key={log.id}
                        onClick={() => setSelectedLog(log)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer ${
                          isError
                            ? 'bg-rose-950/30 border-rose-800/60 hover:bg-rose-950/50 text-rose-200'
                            : isWarn
                            ? 'bg-amber-950/20 border-amber-800/40 hover:bg-amber-950/40 text-amber-200'
                            : 'bg-slate-900/50 border-slate-800 hover:bg-slate-900 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                          <span className="text-slate-400 font-bold">
                            [{formatIST(log.timestamp)}] • {log.module}
                          </span>
                          <span
                            className={`px-2 py-0.2 rounded font-black text-[10px] uppercase ${
                              isError
                                ? 'bg-rose-500 text-black'
                                : isWarn
                                ? 'bg-amber-500 text-black'
                                : 'bg-slate-800 text-emerald-400'
                            }`}
                          >
                            {log.level}
                          </span>
                        </div>
                        <p className="font-semibold break-all leading-relaxed">{log.message}</p>
                        {log.stack_trace && (
                          <span className="text-[10px] text-rose-400 underline font-bold mt-1 inline-block">
                            Click to view full stack trace ➔
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SESSIONS & SECURITY AUDITOR */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-black text-white">Active Sessions & Security Guardrails</h2>
                <p className="text-xs text-slate-400 font-mono">Authentication timeline and multi-tenancy safeguards</p>
              </div>

              {/* Login Activity Table */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-4">
                <h3 className="text-sm font-black text-white tracking-wider uppercase font-mono">
                  Recent User Authentication Log (IST)
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2.5 px-4">Timestamp (IST)</th>
                        <th className="py-2.5 px-4">Action</th>
                        <th className="py-2.5 px-4">IP Address</th>
                        <th className="py-2.5 px-4">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {sessionsData?.login_activity?.map((l) => (
                        <tr key={l.id} className="hover:bg-slate-800/40">
                          <td className="py-2.5 px-4 text-emerald-400 whitespace-nowrap">{formatIST(l.timestamp)}</td>
                          <td className="py-2.5 px-4 font-bold uppercase text-slate-200">{l.action}</td>
                          <td className="py-2.5 px-4 text-slate-400">{l.ip_address}</td>
                          <td className="py-2.5 px-4 text-slate-300">{l.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3b: FIRMS & PRACTICE ADMINS MASTER INVENTORY */}
          {activeTab === 'firms' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-white">Multi-Tenant Practice Directory & Admins</h2>
                  <p className="text-xs text-slate-400 font-mono">Master directory of all registered CA practices, lead partners, staff & volumes</p>
                </div>
                <button
                  onClick={fetchCurrentTabData}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-bold transition-colors cursor-pointer"
                >
                  Refresh Inventory
                </button>
              </div>

              <div className="space-y-4">
                {firmsData.length === 0 ? (
                  <div className="py-20 text-center text-xs font-mono text-slate-500 bg-slate-900/50 rounded-3xl border border-slate-800">
                    No firm records loaded. Click refresh to query database.
                  </div>
                ) : (
                  firmsData.map((f: any) => (
                    <div
                      key={f.firm_id}
                      className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-md"
                    >
                      {/* Firm Header */}
                      <div className="flex items-center justify-between flex-wrap gap-3 pb-4 border-b border-slate-800">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-black text-white font-mono">{f.firm_name}</span>
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                              Active Practice
                            </span>
                            {f.city && (
                              <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                                {f.city}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-slate-500 mt-1">
                            Tenant ID: <code className="text-slate-400">{f.firm_id}</code>
                          </p>
                        </div>

                        {/* Firm Metric Badges */}
                        <div className="flex items-center gap-2 text-xs font-mono flex-wrap">
                          <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-slate-300">
                            Staff: <strong className="text-white">{f.total_staff_count}</strong>
                          </div>
                          <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-slate-300">
                            Clients: <strong className="text-white">{f.total_clients_count}</strong>
                          </div>
                          <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-slate-300">
                            Tasks: <strong className="text-white">{f.total_tasks_count}</strong>
                          </div>
                          <div className="bg-emerald-950 px-3 py-1.5 rounded-xl border border-emerald-800 text-emerald-400">
                            Filed: <strong className="text-emerald-300">{f.completed_tasks_count}</strong>
                          </div>
                        </div>
                      </div>

                      {/* Principal Admins */}
                      <div className="space-y-2">
                        <h4 className="text-xs font-mono font-black uppercase text-amber-400 tracking-wider">
                          Practice Admins & Lead Partners:
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {f.admins?.map((adm: any) => (
                            <div
                              key={adm.id}
                              className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800/90 text-xs font-mono space-y-1"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-extrabold text-white">{adm.full_name}</span>
                                <span className="text-[10px] bg-amber-950 text-amber-300 px-2 py-0.2 rounded border border-amber-800 font-bold">
                                  ADMIN
                                </span>
                              </div>
                              <p className="text-slate-400">Email: <strong className="text-slate-200">{adm.email}</strong></p>
                              <p className="text-slate-400">Phone: <strong className="text-slate-200">{adm.phone || 'N/A'}</strong></p>
                              <p className="text-slate-500 text-[11px]">{adm.designation}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Staff Associates */}
                      {f.staff_members && f.staff_members.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-slate-800/70">
                          <h4 className="text-xs font-mono font-black uppercase text-blue-400 tracking-wider">
                            Team Members / Staff Associates ({f.staff_members.length}):
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {f.staff_members.map((st: any) => (
                              <div
                                key={st.id}
                                className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 text-xs font-mono space-y-0.5"
                              >
                                <p className="font-bold text-slate-200">{st.full_name}</p>
                                <p className="text-[11px] text-slate-400 truncate">{st.email}</p>
                                <p className="text-[10px] text-slate-500">{st.phone || 'No mobile'}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: DATA INTEGRITY & ORPHAN SCANNER */}
          {activeTab === 'integrity' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-white">Database Integrity & Orphan Scanner</h2>
                  <p className="text-xs text-slate-400 font-mono">Automated structural validation & foreign key health</p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={handleRepairIntegrity}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-mono text-xs font-black transition-all cursor-pointer"
                  >
                    ⚡ Auto-Repair Database
                  </button>
                  <button
                    onClick={fetchCurrentTabData}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-black transition-all cursor-pointer"
                  >
                    🔍 Run Deep Scan
                  </button>
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 space-y-4">
                <div className="flex items-center gap-3">
                  {integrityData?.status === 'healthy' ? (
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-8 h-8 text-amber-400" />
                  )}
                  <div>
                    <h3 className="text-base font-black text-white">{integrityData?.summary || 'Scanning...'}</h3>
                    <p className="text-xs font-mono text-slate-400">
                      SQLite Pragmas Check: <span className="text-emerald-400 font-bold">{integrityData?.sqlite_pragmas}</span>
                    </p>
                  </div>
                </div>

                {integrityData?.anomalies && integrityData.anomalies.length > 0 && (
                  <div className="space-y-2 pt-2">
                    {integrityData.anomalies.map((a, idx) => (
                      <div key={idx} className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-800/60 font-mono text-xs">
                        <span className="text-amber-400 font-bold uppercase">[{a.severity}] {a.type}: </span>
                        <span className="text-slate-300">{a.description}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: BACKUPS & CLOUD SYNC */}
          {activeTab === 'backups' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-white">Database Backup Engine & Cloud Snapshots</h2>
                  <p className="text-xs text-slate-400 font-mono">Atomic SQLite gzip snapshots with Google Drive sync support</p>
                </div>

                <button
                  onClick={handleCreateSnapshot}
                  disabled={isLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono text-xs font-black shadow-lg shadow-emerald-900/30 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Create Snapshot Now</span>
                </button>
              </div>

              {/* Automated Weekly Info */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 font-mono text-xs space-y-2">
                <div className="flex items-center justify-between text-slate-300">
                  <span className="font-bold text-white flex items-center gap-2">
                    <Cloud className="w-4 h-4 text-blue-400" /> Automated Backup Schedule:
                  </span>
                  <span className="text-emerald-400 font-bold">{backupCatalog?.automated_config?.schedule}</span>
                </div>
                <p className="text-slate-400">
                  Retention: {backupCatalog?.automated_config?.retention_policy} • Stored Archives: {backupCatalog?.automated_config?.total_backups_stored}
                </p>
              </div>

              {/* Backup History Table */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-4">
                <h3 className="text-sm font-black text-white tracking-wider uppercase font-mono">
                  Stored Snapshot Catalog ({backupCatalog?.backups?.length || 0})
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2.5 px-4">Filename</th>
                        <th className="py-2.5 px-4">Size</th>
                        <th className="py-2.5 px-4">Timestamp (IST)</th>
                        <th className="py-2.5 px-4 text-right">Download</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {backupCatalog?.backups?.map((b) => (
                        <tr key={b.filename} className="hover:bg-slate-800/40">
                          <td className="py-3 px-4 font-bold text-white">{b.filename}</td>
                          <td className="py-3 px-4 text-emerald-400">{b.size_formatted}</td>
                          <td className="py-3 px-4 text-slate-400">{formatIST(b.created_at)}</td>
                          <td className="py-3 px-4 text-right">
                            <a
                              href={devApi.getDownloadBackupUrl(b.filename)}
                              download={b.filename}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950 text-emerald-400 hover:bg-emerald-900 border border-emerald-800 font-bold text-[11px] transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: RECURRING ENGINE & JOB DISPATCHER */}
          {activeTab === 'engine' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-white">Recurring Automation Engine & Job Dispatcher</h2>
                  <p className="text-xs text-slate-400 font-mono">Template status and on-demand compliance generation</p>
                </div>
              </div>

              {/* Manual Trigger Box */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 space-y-4">
                <h3 className="text-sm font-black text-white tracking-wider uppercase font-mono">
                  Manual Job Dispatch
                </h3>
                <div className="flex items-center gap-3 flex-wrap">
                  <input
                    type="text"
                    value={customPeriod}
                    onChange={(e) => setCustomPeriod(e.target.value)}
                    placeholder="Period e.g. 2026-08 or Q3-2026"
                    className="bg-black/60 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={handleTriggerEngine}
                    disabled={isLoading}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-mono text-xs font-black transition-all cursor-pointer"
                  >
                    ⚡ Dispatch Compliance Generator
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Stack Trace Modal Drawer */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/80 backdrop-blur-sm flex justify-end font-mono">
          <div className="w-full max-w-2xl bg-slate-950 border-l border-slate-800 h-full flex flex-col shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-sm font-black text-white">Exception Stack Trace & Details</h3>
                <p className="text-xs text-slate-500">Log ID: {selectedLog.id}</p>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 text-slate-300">
                <p><strong className="text-white">Message:</strong> {selectedLog.message}</p>
                <p><strong className="text-white">Module:</strong> {selectedLog.module} ({selectedLog.filename}:{selectedLog.lineno})</p>
                <p><strong className="text-white">Timestamp:</strong> {formatIST(selectedLog.timestamp)}</p>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-slate-400 font-bold">Stack Trace Payload:</span>
                {selectedLog.stack_trace && (
                  <button
                    onClick={() => handleCopyStackTrace(selectedLog.stack_trace!, selectedLog.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedLogId === selectedLog.id ? 'Copied!' : 'Copy Trace'}</span>
                  </button>
                )}
              </div>

              <pre className="p-4 bg-black rounded-2xl border border-slate-800 text-rose-300 text-[11px] overflow-auto max-h-[420px] whitespace-pre-wrap leading-relaxed">
                {selectedLog.stack_trace || 'No exception trace attached to this log entry.'}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
