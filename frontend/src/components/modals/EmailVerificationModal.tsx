import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  Mail,
  Clock,
  RefreshCw,
  X,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { authApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const EmailVerificationModal: React.FC<Props> = ({ isOpen, onClose, onSuccess }) => {
  const { user, updateUser } = useAuth();
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState<number>(45);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const sendOtp = async () => {
    setIsSending(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const data = await authApi.sendEmailVerificationOtp();
      setCountdown(data.expires_in_seconds || 45);
      setSuccessMsg(`6-Digit OTP dispatched to ${user?.email}`);
      setDigits(['', '', '', '', '', '']);
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to dispatch verification code to email.');
    } finally {
      setIsSending(false);
    }
  };

  useEffect(() => {
    if (isOpen && user?.email) {
      sendOtp();
    }
  }, [isOpen]);

  useEffect(() => {
    let timer: any;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  const handleDigitChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newDigits = [...digits];
    newDigits[index] = value.slice(-1);
    setDigits(newDigits);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const newDigits = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      newDigits[i] = pasted[i];
    }
    setDigits(newDigits);
    const nextIndex = Math.min(pasted.length, 5);
    inputRefs.current[nextIndex]?.focus();
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullOtp = digits.join('');
    if (fullOtp.length !== 6) {
      setError('Please enter complete 6-digit verification code.');
      return;
    }

    if (!user?.email) return;

    setError(null);
    setIsVerifying(true);

    try {
      const res = await authApi.verifyEmail(user.email, fullOtp);
      updateUser({ ...user, is_email_verified: true });
      setSuccessMsg(res.message || 'Email verified successfully!');
      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 1200);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid or expired OTP code. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-5 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-5 top-5 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center space-y-1.5 pt-1">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 mx-auto shadow-xs">
            <Mail className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-black text-slate-900">Verify Your Email Address</h3>
          <p className="text-xs text-slate-500 font-medium">
            Enter the 6-digit verification code sent to <strong className="text-slate-900 font-mono">{user?.email}</strong>
          </p>
        </div>

        {/* Info Banner */}
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-2.5 text-xs text-amber-900 font-medium">
          <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Please check your <strong>Gmail Inbox / Spam folder</strong>. Double-click to copy and paste code directly.</span>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2.5 text-xs text-rose-800 font-bold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2.5 text-xs text-emerald-800 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleVerify} className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Enter 6-Digit Code</span>
              <span className="font-mono text-amber-600 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {countdown > 0 ? `00:${countdown.toString().padStart(2, '0')}` : 'Expired'}
              </span>
            </div>

            <div className="flex justify-between gap-2">
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  className="w-12 h-14 text-center text-xl font-black font-mono bg-slate-50 border-2 border-slate-300 rounded-xl focus:border-amber-600 focus:bg-white focus:outline-none transition-all shadow-2xs"
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isVerifying || digits.join('').length !== 6}
            className="w-full py-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isVerifying ? 'Verifying Code...' : 'Verify Email & Activate Workspace'}</span>
          </button>

          <div className="flex items-center justify-between pt-1 text-xs">
            <button
              type="button"
              onClick={onClose}
              className="text-slate-500 hover:text-slate-800 font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={countdown > 0 || isSending}
              onClick={sendOtp}
              className="text-amber-600 hover:text-amber-800 disabled:text-slate-400 font-bold flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSending ? 'animate-spin' : ''}`} />
              <span>{isSending ? 'Sending...' : 'Resend Code'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
