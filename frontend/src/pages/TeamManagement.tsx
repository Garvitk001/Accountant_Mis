import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Shield,
  ShieldCheck,
  UserCheck,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  RefreshCw,
  X,
  AlertCircle,
  UserPlus,
  Edit,
  Eye,
  CheckCircle2,
  Calendar,
  Lock,
} from 'lucide-react';
import { TeamMemberStats, TeamManagementResponse, Task, UserRole } from '../types';
import { authApi } from '../services/api';
import { StatusPill } from '../components/common/StatusPill';
import { PriorityBadge } from '../components/common/PriorityBadge';
import { formatDateIST } from '../utils/dateUtils';

const STICKER_AVATARS = [
  'https://api.dicebear.com/7.x/notionists/svg?seed=Alexander',
  'https://api.dicebear.com/7.x/notionists/svg?seed=Sophia',
  'https://api.dicebear.com/7.x/notionists/svg?seed=Oliver',
  'https://api.dicebear.com/7.x/lorelei/svg?seed=Aneka',
  'https://api.dicebear.com/7.x/lorelei/svg?seed=Aiden',
  'https://api.dicebear.com/7.x/adventurer/svg?seed=Jasper',
  'https://api.dicebear.com/7.x/micah/svg?seed=Caleb',
  'https://api.dicebear.com/7.x/bottts-neutral/svg?seed=Felix',
  'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Cool',
];

export const TeamManagement: React.FC = () => {
  const [teamData, setTeamData] = useState<TeamManagementResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Add Member Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('staff');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [designation, setDesignation] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(STICKER_AVATARS[0]);
  const [bio, setBio] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Edit Member Modal State
  const [editingMember, setEditingMember] = useState<TeamMemberStats | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('staff');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editDesignation, setEditDesignation] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);
  const [editNewPassword, setEditNewPassword] = useState('');
  const [isEditSubmitting, setIsEditSubmitting] = useState(false);
  const [editModalError, setEditModalError] = useState<string | null>(null);

  // See Work Drawer State
  const [viewingWorkMember, setViewingWorkMember] = useState<TeamMemberStats | null>(null);
  const [memberTasks, setMemberTasks] = useState<Task[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);

  const fetchTeamStats = async () => {
    setIsLoading(true);
    try {
      const data = await authApi.getTeamStats();
      setTeamData(data);
    } catch (err) {
      console.error('Failed to load team management data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamStats();
  }, []);

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password) {
      setModalError('Full Name, Email, and Password are required');
      return;
    }

    setIsSubmitting(true);
    setModalError(null);

    try {
      await authApi.createTeamMember({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password: password,
        role: role,
        phone: phone.trim() || undefined,
        city: city.trim() || undefined,
        designation: designation.trim() || undefined,
        avatar_url: avatarUrl.trim() || undefined,
        bio: bio.trim() || undefined,
      });

      setIsAddModalOpen(false);
      setFullName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setCity('');
      setDesignation('');
      setBio('');
      fetchTeamStats();
    } catch (err: any) {
      setModalError(err.response?.data?.detail || 'Failed to create team member');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (member: TeamMemberStats) => {
    setEditingMember(member);
    setEditFullName(member.full_name);
    setEditEmail(member.email);
    setEditRole(member.role);
    setEditPhone(member.phone || '');
    setEditCity(member.city || '');
    setEditDesignation(member.designation || '');
    setEditIsActive(member.is_active);
    setEditNewPassword('');
    setEditModalError(null);
  };

  const handleSaveMemberEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    setIsEditSubmitting(true);
    setEditModalError(null);

    try {
      await authApi.updateTeamMember(editingMember.id, {
        full_name: editFullName.trim(),
        email: editEmail.trim().toLowerCase(),
        role: editRole,
        phone: editPhone.trim() || undefined,
        city: editCity.trim() || undefined,
        designation: editDesignation.trim() || undefined,
        is_active: editIsActive,
        password: editNewPassword.trim() || undefined,
      });

      setEditingMember(null);
      fetchTeamStats();
    } catch (err: any) {
      setEditModalError(err.response?.data?.detail || 'Failed to update team member details');
    } finally {
      setIsEditSubmitting(false);
    }
  };

  const openMemberWorkDrawer = async (member: TeamMemberStats) => {
    setViewingWorkMember(member);
    setIsLoadingTasks(true);
    try {
      const tasks = await authApi.getUserTasks(member.id);
      setMemberTasks(tasks);
    } catch (err) {
      console.error('Failed to fetch member tasks:', err);
    } finally {
      setIsLoadingTasks(false);
    }
  };

  return (
    <div className="space-y-6 w-full">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-7 rounded-3xl border border-slate-800 flex items-center justify-between gap-6 flex-wrap shadow-md">
        <div>
          <div className="flex items-center gap-2.5">
            <Users className="w-6 h-6 text-brand-400" />
            <h2 className="text-2xl font-black tracking-tight">
              Practice Team Management & Staff Roster
            </h2>
          </div>
          <p className="text-sm text-slate-300 font-medium mt-1">
            Manage accountant profiles, edit credentials & roles, and inspect assigned task velocity.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchTeamStats}
            className="p-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors border border-slate-700 cursor-pointer"
            title="Refresh Live Metrics"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-extrabold shadow-lg shadow-brand-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Team Member</span>
          </button>
        </div>
      </div>

      {/* Team Roster Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <span>Active Team Members ({teamData?.members?.length || 0})</span>
          </h3>
          <span className="text-xs font-mono font-bold text-slate-500">
            Workload distribution & task assignment
          </span>
        </div>

        {isLoading && !teamData ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 bg-slate-100 rounded-3xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Quick Add Member Card */}
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="h-full min-h-[300px] rounded-3xl border-2 border-dashed border-slate-300 hover:border-brand-500 bg-slate-50/50 hover:bg-brand-50/30 p-6 flex flex-col items-center justify-center text-center transition-all group shadow-2xs cursor-pointer"
            >
              <div className="w-14 h-14 rounded-2xl bg-brand-100 group-hover:bg-brand-600 text-brand-600 group-hover:text-white flex items-center justify-center transition-all shadow-xs mb-3">
                <UserPlus className="w-7 h-7" />
              </div>
              <h4 className="text-base font-extrabold text-slate-900 group-hover:text-brand-900">
                + Enroll New Accountant
              </h4>
              <p className="text-xs text-slate-500 font-medium max-w-[200px] mt-1">
                Add senior associate, GST accountant, or co-partner.
              </p>
            </button>

            {teamData?.members?.map((member) => (
              <div
                key={member.id}
                className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div>
                  {/* Top: Avatar & Info */}
                  <div className="flex items-start gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800 font-extrabold text-lg shrink-0 overflow-hidden shadow-2xs">
                      {member.avatar_url?.startsWith('http') || member.avatar_url?.startsWith('/uploads') || member.avatar_url?.startsWith('data:') ? (
                        <img src={member.avatar_url} alt={member.full_name} className="w-full h-full object-cover" />
                      ) : member.avatar_url ? (
                        <span className="text-2xl leading-none select-none">{member.avatar_url}</span>
                      ) : (
                        member.full_name.charAt(0)
                      )}
                    </div>

                    <div className="overflow-hidden flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-base font-extrabold text-slate-900 truncate">{member.full_name}</h4>
                        {member.role === 'admin' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 shrink-0">
                            <Shield className="w-3.5 h-3.5 text-amber-600" /> Practice Manager
                          </span>
                        ) : member.role === 'co_manager' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 shrink-0">
                            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" /> Co-Manager
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 shrink-0">
                            <UserCheck className="w-3.5 h-3.5 text-blue-600" /> Team Member
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-brand-700 font-bold truncate mt-0.5">
                        {member.designation || (member.role === 'admin' ? 'Practice Manager' : member.role === 'co_manager' ? 'Co-Manager' : 'Team Member')}
                      </p>
                    </div>
                  </div>

                  {/* Contact Meta */}
                  <div className="space-y-1.5 text-xs text-slate-600 pt-3.5 border-t border-slate-100 mt-3.5 font-medium">
                    <div className="flex items-center gap-2 truncate">
                      <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="text-slate-800 truncate">{member.email}</span>
                    </div>
                    {member.phone && (
                      <div className="flex items-center gap-2 font-mono">
                        <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{member.phone}</span>
                      </div>
                    )}
                    {member.city && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{member.city}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Workload Meter */}
                <div className="pt-3 border-t border-slate-100 space-y-2.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/60">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="text-slate-700">Assigned Filings:</span>
                    <span className="text-brand-800 font-mono font-bold">{member.assigned_tasks_count} Tasks</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                    <div className="bg-blue-50 p-2 rounded-xl border border-blue-200">
                      <span className="text-[10px] text-blue-800 block font-sans font-bold">In Prep</span>
                      <span className="text-blue-900 font-black text-sm">{member.in_progress_count}</span>
                    </div>
                    <div className="bg-amber-50 p-2 rounded-xl border border-amber-200">
                      <span className="text-[10px] text-amber-800 block font-sans font-bold">Review</span>
                      <span className="text-amber-900 font-black text-sm">{member.review_count}</span>
                    </div>
                    <div className="bg-emerald-50 p-2 rounded-xl border border-emerald-200">
                      <span className="text-[10px] text-emerald-800 block font-sans font-bold">Approved</span>
                      <span className="text-emerald-900 font-black text-sm">{member.completed_count}</span>
                    </div>
                  </div>

                  {/* Actions: Edit & See Work */}
                  <div className="pt-2 flex items-center gap-2">
                    <button
                      onClick={() => openMemberWorkDrawer(member)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-extrabold shadow-2xs transition-all cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-brand-600" />
                      <span>See Work ({member.assigned_tasks_count})</span>
                    </button>

                    <button
                      onClick={() => openEditModal(member)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold shadow-2xs transition-all cursor-pointer"
                      title="Edit Member Details"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Team Member Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-xl w-full shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-extrabold">
                  <Edit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Edit Accountant Details</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Modify designation, contact details, role permissions, and access status.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingMember(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMemberEdit} className="p-6 space-y-4">
              {editModalError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{editModalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Legal Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-brand-500 font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email (Login ID) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-brand-500 font-bold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Designation</label>
                  <input
                    type="text"
                    value={editDesignation}
                    onChange={(e) => setEditDesignation(e.target.value)}
                    placeholder="e.g. Senior Tax Associate"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-brand-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-brand-500 font-mono font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Branch / City</label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    placeholder="e.g. Mumbai Office"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-brand-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Practice Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-brand-500 font-bold"
                  >
                    <option value="staff">Team Member (Preparation & Filing Processing)</option>
                    <option value="co_manager">Co-Manager (Managerial Powers, Cannot Delete Firm)</option>
                    <option value="admin">Practice Manager (Full Control & Firm Deletion Authority)</option>
                  </select>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Reset Password (Leave blank to keep current)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={editNewPassword}
                    onChange={(e) => setEditNewPassword(e.target.value)}
                    placeholder="Enter new 6+ char password..."
                    className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isEditSubmitting}
                  className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-black shadow-md transition-all cursor-pointer"
                >
                  {isEditSubmitting ? 'Saving...' : 'Update Member Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* "See Their Work" Member Tasks Drawer */}
      {viewingWorkMember && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-xl bg-white border-l border-slate-200 h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-brand-100 flex items-center justify-center text-brand-600 font-extrabold">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {viewingWorkMember.full_name}'s Workload
                  </h3>
                  <p className="text-xs text-brand-700 font-bold">
                    {viewingWorkMember.designation || 'Tax Associate'} • {memberTasks.length} Assigned Tasks
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingWorkMember(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Stream */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {isLoadingTasks ? (
                <div className="py-20 text-center text-xs text-slate-500 font-mono">
                  Loading assigned compliance tasks...
                </div>
              ) : memberTasks.length === 0 ? (
                <div className="py-20 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">No active tasks currently assigned</p>
                  <p className="text-xs text-slate-400">Assign tasks from the Compliance Pipeline.</p>
                </div>
              ) : (
                memberTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:border-brand-400 transition-colors space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-extrabold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                        {t.category}
                      </span>
                      <PriorityBadge priority={t.priority} />
                    </div>

                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">{t.title}</h4>
                      <p className="text-xs text-slate-500 font-semibold mt-0.5">
                        Client: <span className="text-slate-800">{t.client?.business_name}</span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <div className="flex items-center gap-1.5 font-mono text-slate-500">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Due: {formatDateIST(t.due_date)}</span>
                      </div>
                      <StatusPill status={t.status} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add New Team Member Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-brand-100 flex items-center justify-center text-brand-600">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Enroll New Team Member</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Create an associate login with dedicated permissions and OTP access.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateMember} className="p-6 space-y-4">
              {modalError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Avatar Preset Selector */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Select 3D Sticker Avatar
                </label>
                <div className="flex items-center gap-3 flex-wrap">
                  {STICKER_AVATARS.map((url: string, idx: number) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAvatarUrl(url)}
                      className={`w-10 h-10 rounded-xl overflow-hidden border-2 bg-white transition-all hover:scale-105 ${
                        avatarUrl === url
                          ? 'border-brand-600 ring-3 ring-brand-500/20 scale-105 bg-brand-50'
                          : 'border-slate-300 hover:border-slate-400'
                      }`}
                    >
                      <img src={url} alt={`Preset ${idx + 1}`} className="w-full h-full object-cover p-0.5" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Legal Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rahul Sen"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email (Login ID) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rahul@practice.in"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-bold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Practice Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-bold"
                  >
                    <option value="staff">Team Member (Prepares Returns & Filings)</option>
                    <option value="co_manager">Co-Manager (Full Operational Powers, Cannot Delete Firm)</option>
                    <option value="admin">Practice Manager (Full Review & Deletion Authority)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-brand-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Designation</label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g. Senior Tax Associate"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-extrabold shadow-sm transition-all cursor-pointer"
                >
                  {isSubmitting ? 'Enrolling...' : 'Enroll Team Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
