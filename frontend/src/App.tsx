import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { AssociateDashboard } from './pages/AssociateDashboard';
import { TeamManagement } from './pages/TeamManagement';
import { PracticeAuditLogs } from './pages/PracticeAuditLogs';
import { TasksPipeline } from './pages/TasksPipeline';
import { ComplianceMatrix } from './pages/ComplianceMatrix';
import { ClientDirectory } from './pages/ClientDirectory';
import { Settings } from './pages/Settings';
import { TaskModal } from './components/tasks/TaskModal';
import { TaskRemarkDrawer } from './components/tasks/TaskRemarkDrawer';
import { ClientModal } from './components/clients/ClientModal';
import { ClientProfileDrawer } from './components/clients/ClientProfileDrawer';
import { RecurringGeneratorModal } from './components/modals/RecurringGeneratorModal';
import { LandingPage } from './pages/LandingPage';
import { Register } from './pages/Register';
import { VerifyEmail } from './pages/VerifyEmail';
import { DevConsole } from './pages/DevConsole';
import { EmailVerificationModal } from './components/modals/EmailVerificationModal';
import { Task, Client, User } from './types';
import { clientsApi, authApi } from './services/api';

export function AppContent() {
  const { user, isLoading: authLoading, isAdmin } = useAuth();
  const [unauthView, setUnauthView] = useState<'landing' | 'login' | 'register' | 'verify_email'>(() => {
    return window.location.hash.startsWith('#verify-email') ? 'verify_email' : 'landing';
  });
  const [verifyEmailParams, setVerifyEmailParams] = useState<{ email?: string; token?: string }>(() => {
    if (window.location.hash.startsWith('#verify-email')) {
      const queryStr = window.location.hash.split('?')[1] || '';
      const params = new URLSearchParams(queryStr);
      return { email: params.get('email') || '', token: params.get('token') || '' };
    }
    return {};
  });
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isDevConsoleOpen, setIsDevConsoleOpen] = useState<boolean>(() => {
    return window.location.hash === '#dev-console' || window.location.pathname === '/dev-console';
  });

  // Global Keyboard Shortcut: Ctrl + Shift + D (or Cmd + Shift + D)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        e.preventDefault();
        setIsDevConsoleOpen((prev) => !prev);
      }
    };

    const handleHashChange = () => {
      if (window.location.hash === '#dev-console') {
        setIsDevConsoleOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  // Modals & Drawers state
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);

  const [isRemarkDrawerOpen, setIsRemarkDrawerOpen] = useState(false);
  const [selectedTaskForRemark, setSelectedTaskForRemark] = useState<Task | null>(null);

  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [clientToEdit, setClientToEdit] = useState<Client | null>(null);

  const [isClientDrawerOpen, setIsClientDrawerOpen] = useState(false);
  const [selectedClientForDrawer, setSelectedClientForDrawer] = useState<Client | null>(null);

  const [isRecurringModalOpen, setIsRecurringModalOpen] = useState(false);
  const [isEmailVerificationModalOpen, setIsEmailVerificationModalOpen] = useState(false);

  // Global cache of clients & users for dropdowns
  const [allClients, setAllClients] = useState<Client[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);

  // Update initial tab when user logs in
  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        setCurrentTab('dashboard');
      } else {
        setCurrentTab('associate_dashboard');
      }
    }
  }, [user?.role]);

  const refreshGlobalData = async () => {
    if (!user) return;
    try {
      const [cls, usrs] = await Promise.all([
        clientsApi.getClients(),
        authApi.getUsers(),
      ]);
      setAllClients(cls);
      setAllUsers(usrs);
    } catch (e) {
      console.error('Failed to preload dropdown data:', e);
    }
  };

  useEffect(() => {
    if (user) {
      refreshGlobalData();
    }
  }, [user]);

  if (isDevConsoleOpen) {
    return (
      <DevConsole
        onExit={() => {
          setIsDevConsoleOpen(false);
          window.location.hash = '';
        }}
      />
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-slate-700 font-bold font-mono">Initializing Accounting Practice System...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    if (unauthView === 'verify_email') {
      return (
        <VerifyEmail
          initialEmail={verifyEmailParams.email}
          initialToken={verifyEmailParams.token}
          onSuccess={() => setUnauthView('login')}
          onBackToLogin={() => setUnauthView('login')}
        />
      );
    }
    if (unauthView === 'login') {
      return (
        <Login
          onBack={() => setUnauthView('landing')}
          onSwitchToRegister={() => setUnauthView('register')}
        />
      );
    }
    if (unauthView === 'register') {
      return (
        <Register
          onBack={() => setUnauthView('landing')}
          onSwitchToLogin={() => setUnauthView('login')}
        />
      );
    }
    return (
      <LandingPage
        onOpenLogin={() => setUnauthView('login')}
        onOpenRegister={() => setUnauthView('register')}
      />
    );
  }

  const handleOpenNewTask = () => {
    setTaskToEdit(null);
    setIsTaskModalOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setTaskToEdit(task);
    setIsTaskModalOpen(true);
  };

  const handleOpenRemarks = (task: Task) => {
    setSelectedTaskForRemark(task);
    setIsRemarkDrawerOpen(true);
  };

  const handleOpenNewClient = () => {
    setClientToEdit(null);
    setIsClientModalOpen(true);
  };

  const handleEditClient = (client: Client) => {
    setClientToEdit(client);
    setIsClientModalOpen(true);
  };

  const handleSelectClient = (client: Client) => {
    setSelectedClientForDrawer(client);
    setIsClientDrawerOpen(true);
  };

  const handleOpenNewTaskForClient = (clientId: string) => {
    setIsClientDrawerOpen(false);
    setTaskToEdit(null);
    setIsTaskModalOpen(true);
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        onOpenRecurringModal={() => setIsRecurringModalOpen(true)}
      />

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50">
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenNewTask={handleOpenNewTask}
          onOpenNewClient={handleOpenNewClient}
          onOpenRecurring={() => setIsRecurringModalOpen(true)}
        />

        {/* Unverified Email Warning Banner for All Users */}
        {user && !user?.is_email_verified && user?.email !== 'admin@camis.in' && (
          <div className="bg-amber-500/15 border-b border-amber-500/30 px-6 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900 flex-wrap">
            <div className="flex items-center gap-2 font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
              <span>
                <strong>Action Required:</strong> Please verify your official email (<strong>{user.email}</strong>) to activate all practice workspace features.
              </span>
            </div>
            <button
              onClick={() => setIsEmailVerificationModalOpen(true)}
              className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <span>Verify Email with OTP ➔</span>
            </button>
          </div>
        )}

        <main className="flex-1 p-5 lg:p-7 overflow-y-auto w-full">
          <div className="w-full">
            {/* Admin Dashboard */}
            {currentTab === 'dashboard' && isAdmin && (
              <Dashboard
                onNavigateToTasks={() => setCurrentTab('tasks')}
                onNavigateToClients={() => setCurrentTab('clients')}
                onNavigateToMatrix={() => setCurrentTab('matrix')}
                onOpenNewTask={handleOpenNewTask}
                onOpenRecurringModal={() => setIsRecurringModalOpen(true)}
                onOpenRemarks={handleOpenRemarks}
              />
            )}

            {/* Associate Dashboard */}
            {currentTab === 'associate_dashboard' && !isAdmin && (
              <AssociateDashboard
                onNavigateToTasks={() => setCurrentTab('tasks')}
                onOpenRemarks={handleOpenRemarks}
                onOpenNewTask={handleOpenNewTask}
              />
            )}

            {/* Admin Team Management */}
            {currentTab === 'team' && isAdmin && (
              <TeamManagement />
            )}

            {/* Practice Audit Logs (Both Roles) */}
            {currentTab === 'audit_logs' && (
              <PracticeAuditLogs />
            )}

            {/* Pipeline (Both Roles) */}
            {currentTab === 'tasks' && (
              <TasksPipeline
                onOpenNewTask={handleOpenNewTask}
                onOpenRemarks={handleOpenRemarks}
                onEditTask={handleEditTask}
                searchQuery={searchQuery}
              />
            )}

            {/* Matrix (Both Roles) */}
            {currentTab === 'matrix' && (
              <ComplianceMatrix
                onOpenRecurringModal={() => setIsRecurringModalOpen(true)}
              />
            )}

            {/* Clients Master Directory (Both Roles with Permissions) */}
            {currentTab === 'clients' && (
              <ClientDirectory
                onOpenNewClient={handleOpenNewClient}
                onEditClient={handleEditClient}
                onSelectClient={handleSelectClient}
                searchQuery={searchQuery}
              />
            )}

            {/* Settings (Both Roles) */}
            {currentTab === 'settings' && (
              <Settings />
            )}
          </div>
        </main>
      </div>

      {/* Modals & Drawers */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSuccess={() => {
          refreshGlobalData();
        }}
        clients={allClients}
        users={allUsers}
        taskToEdit={taskToEdit}
      />

      <TaskRemarkDrawer
        task={selectedTaskForRemark}
        isOpen={isRemarkDrawerOpen}
        onClose={() => setIsRemarkDrawerOpen(false)}
        onRemarkAdded={() => {
          refreshGlobalData();
        }}
      />

      {isAdmin && (
        <ClientModal
          isOpen={isClientModalOpen}
          onClose={() => setIsClientModalOpen(false)}
          onSuccess={() => {
            refreshGlobalData();
          }}
          clientToEdit={clientToEdit}
        />
      )}

      <ClientProfileDrawer
        client={selectedClientForDrawer}
        isOpen={isClientDrawerOpen}
        onClose={() => setIsClientDrawerOpen(false)}
        onOpenNewTaskForClient={handleOpenNewTaskForClient}
      />

      {isAdmin && (
        <RecurringGeneratorModal
          isOpen={isRecurringModalOpen}
          onClose={() => setIsRecurringModalOpen(false)}
          onSuccess={() => {
            refreshGlobalData();
          }}
        />
      )}

      <EmailVerificationModal
        isOpen={isEmailVerificationModalOpen}
        onClose={() => setIsEmailVerificationModalOpen(false)}
        onSuccess={() => {
          refreshGlobalData();
        }}
      />
    </div>
  );
}

export default function App() {
  return <AppContent />;
}
