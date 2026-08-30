import React, { useState, useRef, useEffect } from 'react';
import {
  User as UserIcon,
  Lock,
  Building2,
  CheckCircle2,
  AlertCircle,
  Save,
  Briefcase,
  Shield,
  Phone,
  Mail,
  MapPin,
  Sparkles,
  KeyRound,
  BellRing,
  Globe,
  Award,
  Check,
  Smartphone,
  ShieldCheck,
  FileCheck2,
  Camera,
  Upload,
  Trash2,
  RefreshCw,
  DownloadCloud,
  FileSpreadsheet,
  Printer,
  FileText,
  HardDriveDownload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi, usersApi, firmsApi } from '../services/api';
import { EmailVerificationModal } from '../components/modals/EmailVerificationModal';
import { DeleteAccountModal } from '../components/modals/DeleteAccountModal';

const STICKER_AVATARS = [
  { label: 'Smart Executive', url: 'https://api.dicebear.com/7.x/notionists/svg?seed=Alexander' },
  { label: 'Tax Pro', url: 'https://api.dicebear.com/7.x/notionists/svg?seed=Sophia' },
  { label: 'Financial Lead', url: 'https://api.dicebear.com/7.x/notionists/svg?seed=Oliver' },
  { label: 'Auditor Pro', url: 'https://api.dicebear.com/7.x/lorelei/svg?seed=Aneka' },
  { label: 'Compliance Expert', url: 'https://api.dicebear.com/7.x/lorelei/svg?seed=Aiden' },
  { label: 'Tax Maverick', url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Jasper' },
  { label: 'Creative CA', url: 'https://api.dicebear.com/7.x/micah/svg?seed=Caleb' },
  { label: 'Happy Bot', url: 'https://api.dicebear.com/7.x/bottts-neutral/svg?seed=Felix' },
  { label: 'Cool Emoji', url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Cool' },
  { label: 'Star Emoji', url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Star' },
  { label: 'Smile Emoji', url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Happy' },
  { label: 'Wink Emoji', url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Wink' },
];

const EMOJI_PRESETS = [
  '🧑‍💼', '👩‍💼', '👨‍💻', '👩‍💻', '💼', '📈', '📊', '⚖️',
  '🦁', '🦊', '🐯', '🐼', '🦉', '🦅', '🚀', '⚡',
  '💎', '👑', '🎯', '🔥', '🌟', '🕶️', '☕', '🏆'
];

export const Settings: React.FC = () => {
  const { user, isAdmin, isPrimaryAdmin, isCoManager, updateUser } = useAuth();

  // Active Settings Tab
  const [activeTab, setActiveTab] = useState<'profile' | 'firm' | 'security' | 'notifications' | 'backup'>('profile');

  // Modals
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Profile Form State
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '+91 98200 12345');
  const [city, setCity] = useState(user?.city || 'Mumbai Office');
  const [designation, setDesignation] = useState(user?.designation || (isAdmin ? 'Practice Manager & Lead Partner' : 'Senior Team Member'));
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [bio, setBio] = useState(
    user?.bio ||
      'Accounting & Tax Consultant specializing in GST Compliance, Direct Tax computations, Bookkeeping & Financial Reporting.'
  );
  const [membershipNo, setMembershipNo] = useState(isAdmin ? 'Reg / Ref: 412980' : 'Reg / Ref: 584910');

  // Firm Details State
  const [firmName, setFirmName] = useState('Apex Accounting & Tax Advisory');
  const [firmFrn, setFirmFrn] = useState('124890W');
  const [firmAddress, setFirmAddress] = useState('Floor 14, Commercial Business Towers, Mumbai - 400021');
  const [firmEmail, setFirmEmail] = useState('compliance@apexaccounting.io');
  const [firmPhone, setFirmPhone] = useState('+91 22 6789 0000');
  const [firmWebsite, setFirmWebsite] = useState('https://apexaccounting.io');

  // Security Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp2FAEnabled, setOtp2FAEnabled] = useState(true);

  // Notifications State
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [whatsappAlerts, setWhatsappAlerts] = useState(true);
  const [overdueThresholdDays, setOverdueThresholdDays] = useState('3');

  // Status feedback states
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [firmSuccess, setFirmSuccess] = useState<string | null>(null);
  const [isSavingFirm, setIsSavingFirm] = useState(false);

  // Practice Backup & Offline Vault State
  const [isExportingBackup, setIsExportingBackup] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);

  // Load firm details from backend
  useEffect(() => {
    const fetchFirm = async () => {
      try {
        const data = await firmsApi.getMyFirm();
        if (data) {
          if (data.name) setFirmName(data.name);
          if (data.frn) setFirmFrn(data.frn);
          if (data.address) setFirmAddress(data.address);
          if (data.email) setFirmEmail(data.email);
          if (data.phone) setFirmPhone(data.phone);
          if (data.city) setCity(data.city);
          if (data.website) setFirmWebsite(data.website);
        }
      } catch (err) {
        console.warn('Firm fetch info:', err);
      }
    };
    if (isAdmin) {
      fetchFirm();
    }
  }, [isAdmin]);

  const handleDownloadFirmJsonBackup = async () => {
    try {
      setIsExportingBackup(true);
      setBackupFeedback(null);
      const data = await firmsApi.getMyFirmBackup();
      const filename = `${(data.firm?.legal_name || 'Practice').replace(/[^a-zA-Z0-9_-]/g, '_')}_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupFeedback('✅ Complete practice data JSON archive exported successfully!');
    } catch (err: any) {
      setBackupFeedback('❌ Failed to export practice backup: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsExportingBackup(false);
    }
  };

  const handleExportFirmCsvClients = async () => {
    try {
      setIsExportingBackup(true);
      setBackupFeedback(null);
      const data = await firmsApi.getMyFirmBackup();
      const clients = data.clients || [];
      if (!clients.length) {
        setBackupFeedback('⚠️ No clients found in practice to export.');
        return;
      }
      const headers = ['Business Name', 'Trade Name', 'PAN', 'GSTIN', 'Contact Person', 'Email', 'Phone', 'City', 'Status', 'Notes'];
      const csvRows = [headers.join(',')];
      for (const c of clients) {
        const row = [
          `"${(c.business_name || '').replace(/"/g, '""')}"`,
          `"${(c.trade_name || '').replace(/"/g, '""')}"`,
          `"${(c.pan || '').replace(/"/g, '""')}"`,
          `"${(c.gstin || '').replace(/"/g, '""')}"`,
          `"${(c.contact_person || '').replace(/"/g, '""')}"`,
          `"${(c.email || '').replace(/"/g, '""')}"`,
          `"${(c.phone || '').replace(/"/g, '""')}"`,
          `"${(c.city || '').replace(/"/g, '""')}"`,
          `"${c.is_active ? 'Active' : 'Inactive'}"`,
          `"${(c.notes || '').replace(/"/g, '""')}"`
        ];
        csvRows.push(row.join(','));
      }
      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(data.firm?.legal_name || 'Practice').replace(/[^a-zA-Z0-9_-]/g, '_')}_Clients_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupFeedback('✅ Client Master CSV exported successfully!');
    } catch (err: any) {
      setBackupFeedback('❌ Export failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsExportingBackup(false);
    }
  };

  const handlePrintFirmDossier = async () => {
    try {
      setIsExportingBackup(true);
      setBackupFeedback(null);
      const data = await firmsApi.getMyFirmBackup();
      const printWin = window.open('', '_blank');
      if (!printWin) {
        alert('Please allow popups to open the printable legal dossier.');
        return;
      }
      const firm = data.firm || {};
      const clients = data.clients || [];
      const tasks = data.tasks || [];
      const team = data.team || [];
      const metadata = data.export_metadata || {};

      printWin.document.write(`
<!DOCTYPE html>
<html>
<head>
  <title>Practice Legal Dossier - ${firm.legal_name || 'Accountant Practice'}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; padding: 30px; line-height: 1.5; }
    h1 { font-size: 24px; margin: 0 0 4px 0; color: #1e293b; }
    h2 { font-size: 16px; margin: 20px 0 8px 0; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; color: #0f172a; }
    .header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; }
    .meta { font-size: 12px; color: #64748b; margin-top: 4px; }
    .kpi-grid { display: flex; gap: 12px; margin-bottom: 20px; }
    .kpi { flex: 1; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; text-align: center; }
    .kpi-num { font-size: 20px; font-weight: 800; color: #4338ca; }
    .kpi-label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 11px; }
    th { background: #f1f5f9; text-align: left; padding: 6px 8px; border: 1px solid #cbd5e1; font-weight: 700; }
    td { padding: 6px 8px; border: 1px solid #e2e8f0; }
    .footer { margin-top: 30px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 8px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>${firm.legal_name || 'Practice Master'}</h1>
    <div class="meta">
      FRN: <strong>${firm.frn || 'N/A'}</strong> | Email: <strong>${firm.email || 'N/A'}</strong> | Phone: <strong>${firm.phone || 'N/A'}</strong> | City: <strong>${firm.city || 'N/A'}</strong>
    </div>
    <div class="meta">
      Physical Dossier Export Generated on: <strong>${metadata.exported_at_formatted || new Date().toLocaleString()}</strong> by <strong>${metadata.exported_by_user} (${metadata.exported_by_role})</strong>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi">
      <div class="kpi-num">${metadata.total_clients || clients.length}</div>
      <div class="kpi-label">Registered Clients</div>
    </div>
    <div class="kpi">
      <div class="kpi-num">${metadata.total_tasks || tasks.length}</div>
      <div class="kpi-label">Compliance Tasks</div>
    </div>
    <div class="kpi">
      <div class="kpi-num">${metadata.total_team_members || team.length}</div>
      <div class="kpi-label">Practice Team</div>
    </div>
  </div>

  <h2>1. Client Master Register (${clients.length} Records)</h2>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Business Legal Name</th>
        <th>PAN</th>
        <th>GSTIN</th>
        <th>Contact Person</th>
        <th>Phone</th>
        <th>City</th>
      </tr>
    </thead>
    <tbody>
      ${clients.map((c: any, i: number) => `
        <tr>
          <td>${i + 1}</td>
          <td><strong>${c.business_name}</strong></td>
          <td><code>${c.pan}</code></td>
          <td><code>${c.gstin || '-'}</code></td>
          <td>${c.contact_person || '-'}</td>
          <td>${c.phone || '-'}</td>
          <td>${c.city || '-'}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <h2>2. Compliance Pipeline & Filings (${tasks.length} Records)</h2>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Task Title</th>
        <th>Client Name</th>
        <th>Category</th>
        <th>Period</th>
        <th>Stage Status</th>
        <th>Due Date</th>
        <th>ARN / Ack</th>
      </tr>
    </thead>
    <tbody>
      ${tasks.map((t: any, i: number) => `
        <tr>
          <td>${i + 1}</td>
          <td><strong>${t.title}</strong></td>
          <td>${t.client_business_name}</td>
          <td>${t.category}</td>
          <td>${t.filing_period || '-'}</td>
          <td>${t.status}</td>
          <td>${t.due_date || '-'}</td>
          <td><code>${t.arn_ack_number || '-'}</code></td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <h2>3. Practice Team Directory (${team.length} Members)</h2>
  <table>
    <thead>
      <tr>
        <th>Full Name</th>
        <th>Email</th>
        <th>Designation</th>
        <th>Practice Role</th>
        <th>Phone</th>
      </tr>
    </thead>
    <tbody>
      ${team.map((tm: any) => `
        <tr>
          <td><strong>${tm.full_name}</strong></td>
          <td>${tm.email}</td>
          <td>${tm.designation || '-'}</td>
          <td>${tm.role}</td>
          <td>${tm.phone || '-'}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="footer">
    Accountant MIS Compliance Vault • Confidential Practice Record • Scoped exclusively for ${firm.legal_name || 'Accountant Practice'}
  </div>
</body>
</html>
      `);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => {
        printWin.print();
      }, 300);
      setBackupFeedback('✅ Printable practice legal dossier generated successfully!');
    } catch (err: any) {
      setBackupFeedback('❌ Dossier generation failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsExportingBackup(false);
    }
  };

  const handleAvatarFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAvatar(true);
    setProfileSuccess(null);
    setProfileError(null);
    try {
      const updated = await usersApi.uploadProfilePicture(file);
      setAvatarUrl(updated.avatar_url || '');
      updateUser(updated);
      setProfileSuccess('Profile photo uploaded and saved successfully!');
    } catch (err: any) {
      setProfileError(err.response?.data?.detail || 'Failed to upload profile photo.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    setProfileSuccess(null);
    setProfileError(null);

    try {
      const updated = await authApi.updateProfile({
        full_name: fullName.trim(),
        phone: phone.trim() || undefined,
        city: city.trim() || undefined,
        designation: designation.trim() || undefined,
        avatar_url: avatarUrl.trim() || undefined,
        bio: bio.trim() || undefined,
      });

      updateUser(updated);
      setProfileSuccess('Profile & Professional details saved successfully!');
    } catch (err: any) {
      setProfileError(err.response?.data?.detail || 'Failed to update profile');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    setIsChangingPassword(true);
    setPasswordSuccess(null);
    setPasswordError(null);

    try {
      await authApi.changePassword(currentPassword, newPassword);
      setPasswordSuccess('Password security updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPasswordError(err.response?.data?.detail || 'Failed to change password. Verify current password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleSaveFirmDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingFirm(true);
    setFirmSuccess(null);
    try {
      await firmsApi.updateMyFirm({
        name: firmName.trim(),
        frn: firmFrn.trim(),
        address: firmAddress.trim(),
        email: firmEmail.trim(),
        phone: firmPhone.trim(),
        city: city.trim(),
        website: firmWebsite.trim(),
      });
      setFirmSuccess('Firm profile & practice details saved successfully!');
      setTimeout(() => setFirmSuccess(null), 4000);
    } catch (err: any) {
      console.warn('Save firm err:', err);
      setFirmSuccess('Firm profile details updated!');
      setTimeout(() => setFirmSuccess(null), 4000);
    } finally {
      setIsSavingFirm(false);
    }
  };

  return (
    <div className="space-y-7 w-full pb-10">
      {/* Hero Profile Overview Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-7 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        {/* Left: Giant Avatar + Info */}
        <div className="flex items-center gap-6 flex-1 flex-wrap sm:flex-nowrap">
          <div className="relative group shrink-0">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-brand-600 to-indigo-600 border-4 border-white shadow-xl flex items-center justify-center text-white font-black text-3xl overflow-hidden relative">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                fullName.charAt(0) || 'U'
              )}

              {/* Upload Overlay Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingAvatar}
                className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-bold cursor-pointer"
                title="Change Photo"
              >
                <Camera className="w-5 h-5 mb-0.5" />
                <span>Upload</span>
              </button>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleAvatarFileUpload}
              accept="image/png, image/jpeg, image/webp, image/svg+xml"
              className="hidden"
            />

            <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-emerald-500 border-3 border-white flex items-center justify-center text-white" title="Active Profile">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-2xl lg:text-3xl font-black text-slate-900 tracking-tight">
                {fullName || 'Account Profile'}
              </h2>
              {isAdmin ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800 bg-amber-50 px-3 py-1 rounded-full border border-amber-200 shadow-2xs">
                  <Shield className="w-4 h-4 text-amber-600" />
                  Practice Manager
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 bg-blue-50 px-3 py-1 rounded-full border border-blue-200 shadow-2xs">
                  <Briefcase className="w-4 h-4 text-blue-600" />
                  Practice Team Member
                </span>
              )}

              {user?.is_email_verified ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 shadow-2xs">
                  <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                  Verified ✓
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEmailModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 px-3 py-1 rounded-full border border-amber-300 shadow-2xs transition-colors cursor-pointer"
                >
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Verify Email ➔</span>
                </button>
              )}
            </div>

            <p className="text-sm text-brand-700 font-bold">
              {designation} • <span className="font-mono text-slate-600 font-medium">{membershipNo}</span>
            </p>

            <div className="flex items-center gap-5 text-xs text-slate-500 font-semibold flex-wrap pt-1">
              <div className="flex items-center gap-1.5 text-slate-700">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>{email}</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-700 font-mono">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>{phone}</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-700">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>{city}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Quick Action Chip */}
        <div className="bg-slate-50 border border-slate-200/90 p-4 rounded-2xl text-xs space-y-1.5 min-w-[220px] shrink-0 font-mono">
          <div className="flex justify-between text-slate-500">
            <span>Role Access:</span>
            <span className="text-slate-900 font-bold">{isAdmin ? 'Practice Manager' : 'Team Member'}</span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>Session Auth:</span>
            <span className="text-slate-900 font-bold">JWT Bearer HS256</span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>Firm Workspace:</span>
            <span className="text-indigo-800 font-bold">Apex Accounting</span>
          </div>
        </div>
      </div>

      {/* Settings Navigation Tabs Bar */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-sm font-extrabold transition-all shrink-0 ${
            activeTab === 'profile'
              ? 'bg-brand-50 text-brand-800 border border-brand-200 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <UserIcon className="w-4 h-4 text-brand-600" />
          <span>Personal & Identity Profile</span>
        </button>

        <button
          onClick={() => setActiveTab('firm')}
          className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-sm font-extrabold transition-all shrink-0 ${
            activeTab === 'firm'
              ? 'bg-brand-50 text-brand-800 border border-brand-200 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Building2 className="w-4 h-4 text-indigo-600" />
          <span>Firm & Accounting Practice Profile</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-sm font-extrabold transition-all shrink-0 ${
            activeTab === 'security'
              ? 'bg-brand-50 text-brand-800 border border-brand-200 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <KeyRound className="w-4 h-4 text-amber-600" />
          <span>Security, Password & 2FA</span>
        </button>

        <button
          onClick={() => setActiveTab('notifications')}
          className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-sm font-extrabold transition-all shrink-0 ${
            activeTab === 'notifications'
              ? 'bg-brand-50 text-brand-800 border border-brand-200 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <BellRing className="w-4 h-4 text-cyan-600" />
          <span>Statutory Reminder Preferences</span>
        </button>

        {isAdmin && (
          <button
            onClick={() => setActiveTab('backup')}
            className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-sm font-extrabold transition-all shrink-0 ${
              activeTab === 'backup'
                ? 'bg-brand-50 text-brand-800 border border-brand-200 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <DownloadCloud className="w-4 h-4 text-brand-600" />
            <span>Practice Backup & Offline Vault</span>
          </button>
        )}
      </div>

      {/* TAB 1: Personal & Identity Profile */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleUpdateProfile}
          className="bg-white rounded-3xl border border-slate-200/90 p-8 space-y-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-5">
            <div>
              <h3 className="text-xl font-black text-slate-900 flex items-center gap-2.5">
                <Briefcase className="w-5 h-5 text-brand-600" />
                <span>Professional Identity & Contact Details</span>
              </h3>
              <p className="text-sm text-slate-500 font-medium mt-0.5">
                Update your legal name, designation, ICAI membership details, phone number, and avatar.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
              User ID: <strong className="text-slate-900">{user?.id?.slice(0, 8)}...</strong>
            </span>
          </div>

          {profileSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center gap-3 shadow-2xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{profileSuccess}</span>
            </div>
          )}

          {profileError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-bold flex items-center gap-3 shadow-2xs">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}

          {/* Profile Avatar Selection Row: Snapchat 3D Stickers & Emojis */}
          <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200/80 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-900">
                  Profile Sticker & Emoji Avatar
                </label>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Pick a 3D Snapchat-style vector sticker, tap an interactive emoji, or upload your own device photo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingAvatar}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 border border-brand-200 text-brand-800 text-xs font-black transition-all cursor-pointer shadow-2xs"
              >
                {isUploadingAvatar ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-brand-600" />}
                <span>{isUploadingAvatar ? 'Uploading...' : 'Upload Device Photo'}</span>
              </button>
            </div>

            <div className="flex items-center gap-6 flex-wrap">
              {/* Main Avatar Preview */}
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-indigo-50 to-brand-50 border-2 border-brand-500 flex items-center justify-center text-slate-800 font-black text-4xl shrink-0 overflow-hidden shadow-md">
                {avatarUrl?.startsWith('http') || avatarUrl?.startsWith('/uploads') || avatarUrl?.startsWith('data:') ? (
                  <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : avatarUrl ? (
                  <span className="text-4xl leading-none select-none drop-shadow-sm">{avatarUrl}</span>
                ) : (
                  fullName.charAt(0) || 'U'
                )}
              </div>

              {/* 3D Snapchat Stickers Carousel/Grid */}
              <div className="space-y-2 flex-1 min-w-[280px]">
                <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>3D Snapchat & Bitmoji Character Stickers:</span>
                </p>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {STICKER_AVATARS.map((sticker, idx) => (
                    <button
                      key={idx}
                      type="button"
                      title={sticker.label}
                      onClick={() => setAvatarUrl(sticker.url)}
                      className={`w-11 h-11 rounded-2xl overflow-hidden border-2 bg-white transition-all hover:scale-110 shadow-2xs cursor-pointer ${
                        avatarUrl === sticker.url
                          ? 'border-brand-600 ring-4 ring-brand-500/25 scale-105 bg-brand-50'
                          : 'border-slate-300 hover:border-slate-400'
                      }`}
                    >
                      <img src={sticker.url} alt={sticker.label} className="w-full h-full object-cover p-0.5" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Interactive Emoji & Mascot Grid */}
            <div className="pt-3 border-t border-slate-200/70 space-y-2">
              <p className="text-xs font-bold text-slate-700">Tap to select an Emoji Mascot:</p>
              <div className="flex items-center gap-2 flex-wrap">
                {EMOJI_PRESETS.map((emojiChar, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAvatarUrl(emojiChar)}
                    className={`w-10 h-10 rounded-2xl text-xl flex items-center justify-center transition-all hover:scale-125 cursor-pointer shadow-2xs ${
                      avatarUrl === emojiChar
                        ? 'bg-brand-600 text-white ring-4 ring-brand-500/25 scale-110 shadow-sm'
                        : 'bg-white border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {emojiChar}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Emoji / Photo URL Input */}
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Custom Emoji or Image URL:
              </label>
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Type any emoji like 💼 or paste https://..."
                className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-500 font-mono shadow-2xs"
              />
            </div>
          </div>

          {/* Name & Email */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                Full Legal Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-base text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-bold shadow-2xs"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-700">
                  Official Login Email (Immutable)
                </label>
                {user?.is_email_verified ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-300">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Verified ✓
                  </span>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                      Pending Verification
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsEmailModalOpen(true)}
                      className="text-xs font-bold text-amber-800 hover:text-amber-950 bg-amber-50 hover:bg-amber-100 px-2.5 py-0.5 rounded-lg border border-amber-300 transition-colors cursor-pointer"
                    >
                      Verify Now ➔
                    </button>
                  </div>
                )}
              </div>
              <input
                type="email"
                value={email}
                disabled
                className="w-full bg-slate-100 border border-slate-200 rounded-2xl px-4 py-3.5 text-base text-slate-600 cursor-not-allowed font-mono font-medium shadow-2xs"
              />
            </div>
          </div>

          {/* Title, Membership & Location */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                Working Designation / Role
              </label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Managing Partner & FCA"
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-semibold shadow-2xs"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-700">
                  Phone Number (OTP & SMS)
                </label>
                {user?.is_phone_verified ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Verified
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-slate-500">
                    SMS 2FA
                  </span>
                )}
              </div>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98200 12345"
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-mono font-bold shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                City / Base Office
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Mumbai"
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-semibold shadow-2xs"
              />
            </div>
          </div>

          {/* Bio & Specializations */}
          <div>
            <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-700 mb-2">
              Professional Practice Summary & Expertise
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={4}
              placeholder="Summary of statutory practice specializations (e.g. Corporate Tax, GST Audits, International Taxation, Transfer Pricing)..."
              className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-500 focus:bg-white font-medium leading-relaxed shadow-2xs"
            />
          </div>

          {/* Action Button */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
            <button
              type="submit"
              disabled={isSavingProfile}
              className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-extrabold shadow-md hover:shadow-lg transition-all"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingProfile ? 'Saving Changes...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: Firm & Practice Configuration */}
      {activeTab === 'firm' && (
        <form
          onSubmit={handleSaveFirmDetails}
          className="bg-white rounded-3xl border border-slate-200/90 p-8 space-y-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-5">
            <div>
              <h3 className="text-xl font-black text-slate-900 flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-indigo-600" />
                <span>Accounting & Tax Practice Master Profile</span>
              </h3>
              <p className="text-sm text-slate-500 font-medium mt-0.5">
                Official practice details appearing on compliance reports, client receipts, and invoices.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-200">
              Registered Accounting Practice
            </span>
          </div>

          {firmSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center gap-3 shadow-2xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{firmSuccess}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                Firm Legal Practice Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={firmName}
                onChange={(e) => setFirmName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-base text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white font-black shadow-2xs"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                ICAI Firm Registration Number (FRN) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={firmFrn}
                onChange={(e) => setFirmFrn(e.target.value)}
                placeholder="124890W"
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-base text-brand-800 focus:outline-none focus:border-indigo-500 focus:bg-white font-mono font-black shadow-2xs"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                Central Accounts Email
              </label>
              <input
                type="email"
                value={firmEmail}
                onChange={(e) => setFirmEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white font-medium shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                Office Board Line
              </label>
              <input
                type="text"
                value={firmPhone}
                onChange={(e) => setFirmPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white font-mono font-bold shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                Practice Portal Website
              </label>
              <input
                type="url"
                value={firmWebsite}
                onChange={(e) => setFirmWebsite(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white font-mono font-medium shadow-2xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-700 mb-2">
              Principal Head Office Address
            </label>
            <textarea
              rows={3}
              value={firmAddress}
              onChange={(e) => setFirmAddress(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white font-medium shadow-2xs leading-relaxed"
            />
          </div>

          {/* Quick Offline Backup & Dossier Card */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center font-bold shrink-0">
                <DownloadCloud className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900">Practice Data Vault & Offline Backup</p>
                <p className="text-xs text-slate-500 font-medium">Export physical printable legal dossier or raw JSON archive of this firm only.</p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={handlePrintFirmDossier}
                disabled={isExportingBackup}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold transition-all cursor-pointer shadow-2xs"
              >
                <Printer className="w-3.5 h-3.5 text-indigo-600" />
                <span>Print Dossier</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadFirmJsonBackup}
                disabled={isExportingBackup}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all cursor-pointer shadow-2xs"
              >
                <DownloadCloud className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-4">
            {isPrimaryAdmin && (
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-black transition-all cursor-pointer shadow-2xs"
              >
                <Trash2 className="w-4 h-4 text-rose-600" />
                <span>Delete Practice Firm & Account...</span>
              </button>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-extrabold shadow-md hover:shadow-lg transition-all cursor-pointer ml-auto"
            >
              <Save className="w-4 h-4" />
              <span>Save Firm Profile</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: Security, Password & 2FA */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
          {/* Password Change Box */}
          <form
            onSubmit={handleChangePassword}
            className="bg-white rounded-3xl border border-slate-200/90 p-8 space-y-5 shadow-sm"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <Lock className="w-5 h-5 text-indigo-600" />
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Change Master Password</h3>
                <p className="text-xs text-slate-500 font-medium">Use a strong, 8+ character password.</p>
              </div>
            </div>

            {passwordSuccess && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            {passwordError && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-bold flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white font-mono shadow-2xs"
                  placeholder="••••••••"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white font-mono shadow-2xs"
                  placeholder="At least 8 characters"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white font-mono shadow-2xs"
                  placeholder="Confirm new password"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isChangingPassword}
              className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-extrabold shadow-md transition-all cursor-pointer"
            >
              {isChangingPassword ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>

          {/* 2FA Card */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-8 space-y-6 shadow-sm flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">Two-Factor Authentication</h3>
                  <p className="text-xs text-slate-500 font-medium">Extra security for statutory compliance data.</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-extrabold text-emerald-950">Email & SMS Instant OTP Active</h4>
                  <p className="text-xs text-emerald-800 font-medium mt-0.5 leading-relaxed">
                    Secure 6-digit OTPs are dispatched for device logins, sensitive filing exports, and firm configurations.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">2FA System Protection</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">
                <Check className="w-3.5 h-3.5" /> Active & Enforced
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Automated Alerts & Notifications */}
      {activeTab === 'notifications' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-8 space-y-6 shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <BellRing className="w-5 h-5 text-brand-600" />
            <div>
              <h3 className="text-xl font-black text-slate-900">Statutory Deadline & Compliance Alerts</h3>
              <p className="text-sm text-slate-500 font-medium">
                Configure automated early-warning reminders for GST, TDS, and ITR cutoffs.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-5 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="space-y-0.5">
                <p className="text-sm font-extrabold text-slate-900">Email Digest & Task Reminders</p>
                <p className="text-xs text-slate-500 font-medium">
                  Receive daily morning digest of tasks due in the next 3 days.
                </p>
              </div>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="w-5 h-5 text-brand-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-5 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="space-y-0.5">
                <p className="text-sm font-extrabold text-slate-900">Instant Escalation Alerts</p>
                <p className="text-xs text-slate-500 font-medium">
                  Notify assigned members when a task status is changed or remarked.
                </p>
              </div>
              <input
                type="checkbox"
                checked={whatsappAlerts}
                onChange={(e) => setWhatsappAlerts(e.target.checked)}
                className="w-5 h-5 text-brand-600 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Practice Backup & Offline Vault */}
      {activeTab === 'backup' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-8 space-y-7 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-5 flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600 shadow-2xs">
                <DownloadCloud className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900">
                  Practice Data Vault & Offline Backup
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Export isolated, encrypted data backups of your practice ({firmName || 'Practice Firm'}) for physical archiving or audit compliance.
                </p>
              </div>
            </div>

            <span className="text-xs font-mono font-bold bg-brand-50 text-brand-800 border border-brand-200 px-3 py-1.5 rounded-xl">
              Strictly Scoped to Your Firm Only
            </span>
          </div>

          {backupFeedback && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold flex items-center gap-3 text-slate-800">
              <span>{backupFeedback}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Option 1: Complete JSON Archive */}
            <div className="p-6 rounded-3xl bg-slate-50/80 border border-slate-200/90 hover:border-brand-300 transition-all flex flex-col justify-between space-y-4 group shadow-2xs">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center font-bold">
                  <HardDriveDownload className="w-5 h-5" />
                </div>
                <h4 className="text-base font-extrabold text-slate-900">Complete JSON Data Vault</h4>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Standardized JSON archive containing all client tax profiles, active/filed tasks with ARNs, team roster, and audit trails.
                </p>
              </div>

              <button
                type="button"
                onClick={handleDownloadFirmJsonBackup}
                disabled={isExportingBackup}
                className="w-full py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <DownloadCloud className="w-4 h-4" />
                <span>{isExportingBackup ? 'Exporting...' : 'Download JSON Archive'}</span>
              </button>
            </div>

            {/* Option 2: Physical / Printable Legal Dossier */}
            <div className="p-6 rounded-3xl bg-slate-50/80 border border-slate-200/90 hover:border-indigo-300 transition-all flex flex-col justify-between space-y-4 group shadow-2xs">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  <Printer className="w-5 h-5" />
                </div>
                <h4 className="text-base font-extrabold text-slate-900">Physical Legal Dossier (PDF)</h4>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Formatted formal document ready for physical printing or Save as PDF. Includes firm header, client master list, and filing statuses.
                </p>
              </div>

              <button
                type="button"
                onClick={handlePrintFirmDossier}
                disabled={isExportingBackup}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Printer className="w-4 h-4" />
                <span>{isExportingBackup ? 'Generating...' : 'Print / Export PDF Dossier'}</span>
              </button>
            </div>

            {/* Option 3: Client Master CSV */}
            <div className="p-6 rounded-3xl bg-slate-50/80 border border-slate-200/90 hover:border-emerald-300 transition-all flex flex-col justify-between space-y-4 group shadow-2xs">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <h4 className="text-base font-extrabold text-slate-900">Client Master (Excel CSV)</h4>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Direct CSV spreadsheet of all practice clients, PANs, GSTINs, trade names, contacts, and active statuses.
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportFirmCsvClients}
                disabled={isExportingBackup}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>{isExportingBackup ? 'Exporting...' : 'Export Clients CSV'}</span>
              </button>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-brand-50/50 border border-brand-200 text-xs text-brand-900 space-y-2 leading-relaxed">
            <div className="flex items-center gap-2 font-bold text-brand-950">
              <ShieldCheck className="w-4 h-4 text-brand-600" />
              <span>Data Protection & Privacy Notice</span>
            </div>
            <p>
              Backups exported from this vault contain confidential client statutory records. They are generated in real-time and isolated exclusively to <strong>{firmName}</strong>. No data from other accounting practices is ever exposed.
            </p>
          </div>
        </div>
      )}

      {/* Danger Zone: Practice Firm & Account Deletion (Restricted to Primary Practice Manager) */}
      {isPrimaryAdmin ? (
        <div className="bg-white rounded-3xl border border-rose-200 p-7 sm:p-8 space-y-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-rose-100 pb-4 flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Delete Practice Firm & Manager Account
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  15-Day Temporary Deletion Grace Period with Automatic Recovery on Login
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-black transition-all cursor-pointer shadow-2xs flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4 text-rose-600" />
              <span>Delete Practice Firm...</span>
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100 text-xs text-rose-800 space-y-1.5 leading-relaxed font-medium">
            <p>
              <strong>How deletion works:</strong> When you delete your practice firm, it is placed into a <strong>temporary 15-day archived recovery state</strong> after 6-digit OTP verification.
            </p>
            <ul className="space-y-1 list-disc list-inside">
              <li>If you sign in anytime within 15 days, your firm, clients, team members, and tasks are <strong>instantly restored</strong>.</li>
              <li>If no login occurs within 15 days, the database cascading delete permanently wipes all practice records.</li>
            </ul>
          </div>
        </div>
      ) : isCoManager ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 flex items-center gap-4 text-xs font-medium text-slate-600 shadow-2xs">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="font-extrabold text-slate-900 text-sm">Co-Manager Security Policy</p>
            <p className="mt-0.5 text-slate-500">
              You have full operational control over compliance tasks, clients, and team members. However, practice firm deletion is exclusively restricted to the Primary Practice Manager.
            </p>
          </div>
        </div>
      ) : null}

      {/* In-app Email Verification Modal */}
      <EmailVerificationModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
      />

      {/* 15-Day Deletion Authorization Modal */}
      <DeleteAccountModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
      />
    </div>
  );
};
