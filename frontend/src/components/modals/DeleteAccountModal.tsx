import React, { useState, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  X,
  Trash2,
  Lock,
  RefreshCw,
  Clock,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { authApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const DeleteAccountModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const [step, setStep] = useState<'confirm' | 'otp' | 'success'>('confirm');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(45);
  const [canResend, setCanResend] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scheduledDate, setScheduledDate] = useState<string>('');

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    let interval: any;
    if (step === 'otp' && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  if (!isOpen) return null;

  const handleRequestOtp = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await authApi.sendDeleteAccountOtp();
      setStep('otp');
      setTimer(45);
      setCanResend(false);
      setOtp(['', '', '', '', '', '']);
      setTimeout(() => inputRefs.current[0]?.focus(), 150);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to dispatch deletion authorization code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (index: number, val: string) => {
    if (val.length > 1) {
      val = val.slice(-1);
    }
    const newOtp = [...otp];
    newOtp[index] = val;
    setOtp(newOtp);

    if (val && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim().replace(/[^0-9]/g, '');
    if (pastedData) {
      const digits = pastedData.slice(0, 6).split('');
      const newOtp = [...otp];
      digits.forEach((digit, idx) => {
        if (idx < 6) newOtp[idx] = digit;
      });
      setOtp(newOtp);
      const focusIndex = Math.min(digits.length, 5);
      inputRefs.current[focusIndex]?.focus();
    }
  };

  const handleVerifyAndDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length !== 6) {
      setError('Please enter the full 6-digit authorization code.');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await authApi.verifyAndDeleteAccount(code);
      setScheduledDate(res.scheduled_permanent_delete_at || '15 days from now');
      setStep('success');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid or expired authorization code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinishAndLogout = () => {
    logout();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full border border-rose-200 shadow-2xl overflow-hidden p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                {user?.role === 'admin' ? 'Delete Practice Firm & Account' : 'Delete User Account'}
              </h3>
              <p className="text-xs text-slate-500 font-medium">15-Day Temporary Deletion & Recovery Window</p>
            </div>
          </div>

          {step !== 'success' && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* STEP 1: INITIAL WARNING & EXPLANATION */}
        {step === 'confirm' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
              <div className="flex items-center gap-2 text-rose-800 font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>15-Day Grace Period Recovery Policy</span>
              </div>
              <p className="text-xs text-rose-700 leading-relaxed font-medium">
                Upon deletion, your account and practice firm will be placed in a <strong>temporary 15-day archived recovery state</strong>.
              </p>
              <ul className="text-xs text-rose-700 space-y-1 list-disc list-inside font-medium">
                <li>You can recover and restore your account anytime by simply logging in within 15 days.</li>
                <li>After 15 days, all practice clients, tasks, and files will be permanently purged.</li>
                <li>Requires 6-digit OTP verification sent to <strong>{user?.email}</strong>.</li>
              </ul>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-800 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition-all cursor-pointer"
              >
                Cancel & Keep Account
              </button>
              <button
                type="button"
                onClick={handleRequestOtp}
                disabled={isLoading}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-black transition-all cursor-pointer shadow-md shadow-rose-900/20 flex items-center gap-2"
              >
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldAlert className="w-4 h-4" />}
                <span>Send Deletion OTP ➔</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: OTP VERIFICATION */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyAndDelete} className="space-y-5">
            <div className="text-center space-y-1">
              <p className="text-xs text-slate-600 font-medium">
                Enter the 6-digit authorization code dispatched to:
              </p>
              <p className="text-xs font-mono font-bold text-slate-900 bg-slate-100 py-1 px-3 rounded-lg inline-block border border-slate-200">
                {user?.email}
              </p>
            </div>

            {/* OTP 6-Box Input with onPaste */}
            <div className="flex justify-center gap-2 sm:gap-2.5">
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  className="w-11 h-13 text-center text-xl font-mono font-extrabold bg-slate-50 border-2 border-slate-200 rounded-2xl text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white transition-all shadow-2xs"
                />
              ))}
            </div>

            {/* Timer & Resend */}
            <div className="flex items-center justify-between text-xs font-mono pt-1">
              <div className="flex items-center gap-1.5 text-slate-500">
                <Clock className="w-3.5 h-3.5" />
                <span>Expires in: <strong className="text-rose-600">{timer}s</strong></span>
              </div>

              {canResend ? (
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  disabled={isLoading}
                  className="text-rose-600 font-bold hover:underline cursor-pointer"
                >
                  Resend OTP
                </button>
              ) : (
                <span className="text-slate-400">Resend in {timer}s</span>
              )}
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-800 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep('confirm')}
                className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition-all cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isLoading || otp.join('').length !== 6}
                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-black transition-all cursor-pointer shadow-md shadow-rose-900/20 flex items-center gap-2"
              >
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                <span>Authorize & Delete Practice ➔</span>
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: SUCCESS & LOGOUT PROMPT */}
        {step === 'success' && (
          <div className="text-center space-y-4 py-2">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h4 className="text-base font-black text-slate-900">Account Temporarily Deleted</h4>
              <p className="text-xs text-slate-500 font-medium">
                A confirmation email has been dispatched to <strong>{user?.email}</strong>.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left text-xs text-amber-900 font-medium space-y-1.5 font-mono">
              <div className="flex items-center gap-2 font-bold text-amber-950">
                <Calendar className="w-4 h-4 text-amber-600" />
                <span>15-Day Recovery Window Active</span>
              </div>
              <p>
                If you wish to restore your practice firm and account, simply sign in with your email and password before the 15-day deadline.
              </p>
            </div>

            <button
              type="button"
              onClick={handleFinishAndLogout}
              className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs transition-all shadow-lg cursor-pointer"
            >
              Sign Out & Close Session ➔
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
