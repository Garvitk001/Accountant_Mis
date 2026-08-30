import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi, OTPResponseData } from '../services/api';
import {
  Shield,
  Sparkles,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  UserCheck,
  Phone,
  Mail,
  KeyRound,
  Lock,
  Clock,
  RefreshCw,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';

interface LoginProps {
  onBack?: () => void;
  onSwitchToRegister?: () => void;
}

export const Login: React.FC<LoginProps> = ({ onBack, onSwitchToRegister }) => {
  const { login, loginWithPhone, loginWithOtp } = useAuth();

  // Mode: 'password', 'otp', or 'forgot'
  const [authMode, setAuthMode] = useState<'password' | 'otp' | 'forgot'>('password');

  // Password tab state
  const [accountInput, setAccountInput] = useState('admin@camis.in');
  const [password, setPassword] = useState('admin123');

  // OTP tab state
  const [otpIdentifier, setOtpIdentifier] = useState('+91 98200 12345');
  const [otpSentData, setOtpSentData] = useState<OTPResponseData | null>(null);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState<number>(0);
  const [isRequestingOtp, setIsRequestingOtp] = useState(false);

  // Forgot Password state
  const [forgotIdentifier, setForgotIdentifier] = useState('admin@camis.in');
  const [forgotSentData, setForgotSentData] = useState<OTPResponseData | null>(null);
  const [forgotOtpDigits, setForgotOtpDigits] = useState(['', '', '', '', '', '']);
  const [isForgotOtpVerified, setIsForgotOtpVerified] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Common states
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // OTP Inputs refs for auto-focus
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const forgotInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Countdown timer effect
  useEffect(() => {
    let timer: any;
    if (countdown > 0) {
      timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  // Password submission (Auto-detects Email vs Phone)
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const inputClean = accountInput.trim();
    if (!inputClean || !password) {
      setError('Please provide your login email or mobile number and password.');
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      if (inputClean.includes('@')) {
        await login(inputClean, password);
      } else {
        await loginWithPhone(inputClean, password);
      }
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 'Authentication failed. Please verify credentials.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // OTP Request
  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!otpIdentifier.trim()) {
      setError('Please enter your registered email or phone number.');
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setIsRequestingOtp(true);

    try {
      const data = await authApi.requestOtp(otpIdentifier.trim());
      setOtpSentData(data);
      setCountdown(data.expires_in_seconds || 45);
      setSuccessMsg(`6-Digit OTP sent successfully to ${otpIdentifier}`);
      setOtpDigits(['', '', '', '', '', '']);
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to generate OTP. Check registered identifier.');
    } finally {
      setIsRequestingOtp(false);
    }
  };

  // OTP Digits input handler
  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newDigits = [...otpDigits];
    newDigits[index] = value.slice(-1);
    setOtpDigits(newDigits);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const newDigits = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      newDigits[i] = pasted[i];
    }
    setOtpDigits(newDigits);
    const nextIndex = Math.min(pasted.length, 5);
    inputRefs.current[nextIndex]?.focus();
  };

  // OTP Verification Submission
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullOtp = otpDigits.join('');
    if (fullOtp.length !== 6) {
      setError('Please enter complete 6-digit OTP code.');
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      await loginWithOtp(otpIdentifier.trim(), fullOtp);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid or expired OTP code.');
    } finally {
      setIsLoading(false);
    }
  };

  // Forgot Password Request OTP
  const handleForgotRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!forgotIdentifier.trim()) {
      setError('Please enter your registered email address or phone number.');
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setIsRequestingOtp(true);

    try {
      const data = await authApi.requestPasswordResetOtp(forgotIdentifier.trim());
      setForgotSentData(data);
      setCountdown(data.expires_in_seconds || 45);
      setSuccessMsg(`Reset verification code sent to ${forgotIdentifier}`);
      setForgotOtpDigits(['', '', '', '', '', '']);
      setTimeout(() => forgotInputRefs.current[0]?.focus(), 100);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to request reset OTP. Check identifier.');
    } finally {
      setIsRequestingOtp(false);
    }
  };

  // Forgot Password Digit Handler
  const handleForgotOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newDigits = [...forgotOtpDigits];
    newDigits[index] = value.slice(-1);
    setForgotOtpDigits(newDigits);

    if (value && index < 5) {
      forgotInputRefs.current[index + 1]?.focus();
    }
  };

  const handleForgotOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const newDigits = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      newDigits[i] = pasted[i];
    }
    setForgotOtpDigits(newDigits);
    const nextIndex = Math.min(pasted.length, 5);
    forgotInputRefs.current[nextIndex]?.focus();
  };

  // Forgot Password Reset Submission
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullOtp = forgotOtpDigits.join('');
    if (fullOtp.length !== 6) {
      setError('Please enter complete 6-digit OTP code.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError(null);
    setIsResetting(true);

    try {
      const res = await authApi.resetPassword(forgotIdentifier.trim(), fullOtp, newPassword);
      setSuccessMsg(res.message || 'Password reset successful! You can now sign in.');
      setAccountInput(forgotIdentifier.trim());
      setPassword(newPassword);
      setForgotSentData(null);
      setTimeout(() => {
        setAuthMode('password');
      }, 1500);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to reset password. Please check OTP.');
    } finally {
      setIsResetting(false);
    }
  };

  // Quick preset test login
  const handleQuickLogin = (email: string, phone: string, pass: string) => {
    setAccountInput(email);
    setPassword(pass);
    setOtpIdentifier(phone);
    setForgotIdentifier(email);
    setError(null);
    setSuccessMsg(null);
    setOtpSentData(null);
    setForgotSentData(null);
  };

  const formatCountdown = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-brand-50 flex items-center justify-center p-4 selection:bg-brand-500 selection:text-white relative">
      {onBack && (
        <div className="absolute top-6 left-6 z-20">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-700 font-extrabold text-sm border border-slate-200 shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500" />
            <span>Back to Home</span>
          </button>
        </div>
      )}

      <div className="w-full max-w-md space-y-6">
        {/* Brand Logo Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white font-black text-xl tracking-wider shadow-xl shadow-brand-500/20 border border-brand-400 mx-auto">
            MIS
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            ACCOUNTANT MIS PLATFORM
          </h1>
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-brand-700 bg-brand-50 inline-block px-3 py-1 rounded-full border border-brand-200">
            Accounting & Tax Compliance System
          </p>
        </div>

        {/* Login Box */}
        <div className="bg-white border border-slate-200/90 rounded-3xl p-7 shadow-xl space-y-5">
          {/* Top Mode Tabs (Only Password vs Instant OTP) */}
          {authMode !== 'forgot' ? (
            <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('password');
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  authMode === 'password'
                    ? 'bg-white text-slate-900 shadow-sm font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Password</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('otp');
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  authMode === 'otp'
                    ? 'bg-white text-slate-900 shadow-sm font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Instant OTP</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Reset Account Password</h3>
                  <p className="text-[11px] text-slate-500 font-medium">Verify 6-digit code to set a new password</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('password');
                  setError(null);
                  setSuccessMsg(null);
                  setIsForgotOtpVerified(false);
                  setForgotSentData(null);
                }}
                className="text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              >
                ← Back to Sign In
              </button>
            </div>
          )}

          {/* Preset Helper Banner */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-600">
              <span className="flex items-center gap-1.5 text-slate-800">
                <UserCheck className="w-3.5 h-3.5 text-brand-600" />
                1-Click Preset Accounts:
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin@camis.in', '+91 98200 12345', 'admin123')}
                className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-left transition-colors cursor-pointer"
              >
                <p className="text-[11px] font-black leading-tight">Admin Partner</p>
                <p className="text-[10px] text-amber-800 font-mono truncate">admin@camis.in</p>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('priya@camis.in', '+91 98110 54321', 'staff123')}
                className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 text-left transition-colors cursor-pointer"
              >
                <p className="text-[11px] font-black leading-tight">Staff Associate</p>
                <p className="text-[10px] text-blue-800 font-mono truncate">priya@camis.in</p>
              </button>
            </div>
          </div>

          {/* Feedback Messages */}
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: Password Login */}
          {authMode === 'password' && (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                  Email Address or Mobile Phone
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={accountInput}
                    onChange={(e) => setAccountInput(e.target.value)}
                    placeholder="admin@camis.in or +91 98200 12345"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-4 pr-10 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-500 focus:bg-white font-medium"
                  />
                  <div className="absolute right-3.5 top-3.5 text-slate-400 pointer-events-none">
                    {accountInput.includes('@') ? <Mail className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    Security Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('forgot');
                      setError(null);
                      setSuccessMsg(null);
                    }}
                    className="text-[11px] font-extrabold text-brand-600 hover:text-brand-800 hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-4 pr-11 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-500 focus:bg-white font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{isLoading ? 'Verifying Credentials...' : 'Sign In with Password'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* TAB 2: OTP Login */}
          {authMode === 'otp' && (
            <div className="space-y-4">
              {!otpSentData ? (
                <form onSubmit={handleRequestOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                      Registered Phone Number or Email
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={otpIdentifier}
                        onChange={(e) => setOtpIdentifier(e.target.value)}
                        placeholder="+91 98200 12345 or priya@camis.in"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-4 pr-10 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white font-medium font-mono"
                      />
                      <div className="absolute right-3.5 top-3.5 text-slate-400 pointer-events-none">
                        {otpIdentifier.includes('@') ? <Mail className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium mt-1">
                      A 6-digit one-time code will be dispatched to your registered device.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isRequestingOtp}
                    className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{isRequestingOtp ? 'Dispatching OTP...' : 'Send 6-Digit OTP'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-2xl flex items-center gap-2.5 text-xs text-indigo-900 font-medium">
                    <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>
                      6-digit verification code sent to your registered Gmail address for <strong className="font-mono text-indigo-950">{otpIdentifier}</strong>. Please check your <strong>Gmail Inbox / Spam folder</strong>.
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>Enter 6-Digit Code</span>
                      <span className="font-mono text-indigo-600 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {countdown > 0 ? formatCountdown(countdown) : 'Expired'}
                      </span>
                    </div>

                    <div className="flex justify-between gap-2">
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            inputRefs.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          onPaste={handleOtpPaste}
                          className="w-12 h-14 text-center text-xl font-black font-mono bg-slate-50 border-2 border-slate-300 rounded-xl focus:border-indigo-600 focus:bg-white focus:outline-none transition-all"
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || otpDigits.join('').length !== 6}
                    className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{isLoading ? 'Verifying OTP...' : 'Confirm & Access Workspace'}</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </button>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setOtpSentData(null)}
                      className="text-slate-500 hover:text-slate-800 font-bold cursor-pointer"
                    >
                      Change Number
                    </button>
                    <button
                      type="button"
                      disabled={countdown > 0 || isRequestingOtp}
                      onClick={() => handleRequestOtp()}
                      className="text-indigo-600 hover:text-indigo-800 disabled:text-slate-400 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Resend Code</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 3: Forgot Password */}
          {authMode === 'forgot' && (
            <div className="space-y-4">
              {!forgotSentData ? (
                <form onSubmit={handleForgotRequestOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                      Account Email or Registered Mobile
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={forgotIdentifier}
                        onChange={(e) => setForgotIdentifier(e.target.value)}
                        placeholder="admin@camis.in or +91 98200 12345"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-4 pr-10 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white font-medium"
                      />
                      <div className="absolute right-3.5 top-3.5 text-slate-400 pointer-events-none">
                        {forgotIdentifier.includes('@') ? <Mail className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium mt-1">
                      We will verify your identity with a secure 6-digit OTP before resetting your password.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isRequestingOtp}
                    className="w-full py-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{isRequestingOtp ? 'Dispatching Reset Code...' : 'Send Reset Code'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : !isForgotOtpVerified ? (
                /* Step 2: Verify 6-Digit Reset OTP */
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fullOtp = forgotOtpDigits.join('');
                    if (fullOtp.length !== 6) {
                      setError('Please enter complete 6-digit OTP code.');
                      return;
                    }
                    setError(null);
                    setSuccessMsg('OTP code confirmed! Please enter your new password below.');
                    setIsForgotOtpVerified(true);
                  }}
                  className="space-y-4"
                >
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-2.5 text-xs text-amber-900 font-medium">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      6-digit reset code sent to your registered Gmail address for <strong className="font-mono text-amber-950">{forgotIdentifier}</strong>. Please check your <strong>Gmail Inbox / Spam folder</strong>.
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>Enter 6-Digit OTP</span>
                      <span className="font-mono text-amber-600 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {countdown > 0 ? formatCountdown(countdown) : 'Expired'}
                      </span>
                    </div>

                    <div className="flex justify-between gap-2">
                      {forgotOtpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            forgotInputRefs.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleForgotOtpChange(idx, e.target.value)}
                          onPaste={handleForgotOtpPaste}
                          className="w-12 h-14 text-center text-xl font-black font-mono bg-slate-50 border-2 border-slate-300 rounded-xl focus:border-amber-600 focus:bg-white focus:outline-none transition-all"
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={forgotOtpDigits.join('').length !== 6}
                    className="w-full py-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Verify 6-Digit OTP</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </button>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotSentData(null);
                        setIsForgotOtpVerified(false);
                      }}
                      className="text-slate-500 hover:text-slate-800 font-bold cursor-pointer"
                    >
                      Change Contact
                    </button>
                    <button
                      type="button"
                      disabled={countdown > 0 || isRequestingOtp}
                      onClick={() => handleForgotRequestOtp()}
                      className="text-amber-600 hover:text-amber-800 disabled:text-slate-400 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Resend Code</span>
                    </button>
                  </div>
                </form>
              ) : (
                /* Step 3: Only Shown AFTER OTP is Verified - Set New Password */
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2.5 text-xs text-emerald-900 font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>OTP Verified for {forgotIdentifier}. Set your new password below:</span>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                      New Password (min 6 chars)
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new strong password"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-4 pr-11 py-3 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-4 pr-11 py-3 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isResetting || !newPassword || newPassword.length < 6}
                    className="w-full py-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{isResetting ? 'Updating Password...' : 'Save New Password & Sign In'}</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotOtpVerified(false);
                        setForgotSentData(null);
                      }}
                      className="text-xs text-slate-500 hover:text-slate-800 font-bold cursor-pointer"
                    >
                      Start Over
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Footer Register Link */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>New CA Practice / Tax Firm?</span>
            {onSwitchToRegister && (
              <button
                type="button"
                onClick={onSwitchToRegister}
                className="font-extrabold text-brand-600 hover:text-brand-800 hover:underline cursor-pointer"
              >
                Register Firm Free
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
