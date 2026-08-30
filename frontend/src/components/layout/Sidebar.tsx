import {
  LayoutDashboard,
  KanbanSquare,
  Grid3X3,
  Building2,
  CalendarSync,
  LogOut,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  Settings as SettingsIcon,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface Props {
  currentTab: string;
  onTabChange: (tab: string) => void;
  onOpenRecurringModal: () => void;
}

export const Sidebar: React.FC<Props> = ({ currentTab, onTabChange, onOpenRecurringModal }) => {
  const { user, logout, isAdmin } = useAuth();

  const adminNavItems = [
    { id: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
    { id: 'team', label: 'Team Management', icon: Users },
    { id: 'audit_logs', label: 'Practice Audit Logs', icon: ShieldAlert },
    { id: 'tasks', label: 'Task To-Do List', icon: KanbanSquare },
    { id: 'matrix', label: 'Filing Status Board', icon: Grid3X3 },
    { id: 'clients', label: 'Clients Directory', icon: Building2 },
  ];

  const associateNavItems = [
    { id: 'associate_dashboard', label: 'Associate Workspace', icon: Briefcase },
    { id: 'audit_logs', label: 'Practice Audit Logs', icon: ShieldAlert },
    { id: 'tasks', label: 'My Task To-Do List', icon: KanbanSquare },
    { id: 'matrix', label: 'Filing Status Board', icon: Grid3X3 },
    { id: 'clients', label: 'Clients (Read-Only)', icon: Building2 },
  ];

  const navItems = isAdmin ? adminNavItems : associateNavItems;

  return (
    <aside className="w-72 bg-white border-r border-slate-200 flex flex-col flex-shrink-0 select-none shadow-xs">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-100 flex items-center gap-3.5 bg-slate-50/70">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white font-black text-lg tracking-wider shadow-md shadow-brand-500/20 shrink-0">
          MIS
        </div>
        <div className="overflow-hidden">
          <h1 className="text-base font-extrabold text-slate-900 tracking-tight leading-tight">
            TAX & AUDIT MIS
          </h1>
          <p className="text-xs text-slate-500 font-semibold truncate mt-0.5">
            Apex Accounting & Tax Advisory
          </p>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="p-4 flex-1 space-y-1.5 overflow-y-auto">
        <div className="px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
          {isAdmin ? 'Manager Workspace' : 'Team Member Workspace'}
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${isActive
                  ? 'bg-brand-50 text-brand-700 border border-brand-200/80 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-brand-600' : 'text-slate-500'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        {isAdmin && (
          <>
            <div className="pt-6 px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Automation Engine
            </div>
            <button
              onClick={onOpenRecurringModal}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 hover:border-indigo-300 transition-all group shadow-xs cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <CalendarSync className="w-5 h-5 text-indigo-600 group-hover:rotate-45 transition-transform" />
                <span>Auto-Generate</span>
              </div>
              <span className="text-xs bg-indigo-200 text-indigo-900 px-2 py-0.5 rounded-md font-mono font-bold">
                ENGINE
              </span>
            </button>
          </>
        )}

        <div className="pt-4 border-t border-slate-200/80 mt-4 space-y-1">
          <button
            onClick={() => onTabChange('settings')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${currentTab === 'settings'
                ? 'bg-brand-50 text-brand-700 border border-brand-200/80 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
          >
            <SettingsIcon className={`w-5 h-5 ${currentTab === 'settings' ? 'text-brand-600' : 'text-slate-500'}`} />
            <span>{isAdmin ? 'Practice Settings' : 'My Settings'}</span>
          </button>
        </div>
      </div>

      {/* User Profile & Role Footer */}
      <div className="p-4 border-t border-slate-200/80 bg-slate-50/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-brand-700 flex items-center justify-center text-white font-bold text-sm shrink-0 overflow-hidden shadow-xs">
              {user?.avatar_url?.startsWith('http') || user?.avatar_url?.startsWith('/uploads') || user?.avatar_url?.startsWith('data:') ? (
                <img src={user.avatar_url} alt={user.full_name} className="w-full h-full object-cover" />
              ) : user?.avatar_url ? (
                <span className="text-xl leading-none select-none">{user.avatar_url}</span>
              ) : (
                user?.full_name?.charAt(0) || 'U'
              )}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-slate-900 truncate">
                {user?.full_name}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                {user?.role === 'admin' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    <Shield className="w-3.5 h-3.5 text-amber-600" /> Practice Manager
                  </span>
                ) : user?.role === 'co_manager' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" /> Co-Manager
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" /> Team Member
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={logout}
            title="Sign Out"
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-lg transition-colors ml-1"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
