import React, { useState, useEffect } from 'react';
import { Mail, CheckCircle2, AlertCircle, ArrowRight, ShieldCheck, RefreshCw } from 'lucide-react';
import { authApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface Props {
  initialEmail?: string;
  initialToken?: string;
  onSuccess: () => void;
  onBackToLogin: () => void;
}

export const VerifyEmail: React.FC<Props> = ({
  initialEmail = '',
  initialToken = '',
  onSuccess,
  onBackToLogin,
}) => {
  const { updateUser } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [otpCode, setOtpCode] = useState(initialToken && initialToken.length === 6 ? initialToken : '');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  // Auto-verify if full link token passed
  useEffect(() => {
    if (initialEmail && initialToken && initialToken.length > 10) {
      handleVerify(initialToken);
    }
  }, [initialEmail, initialToken]);

  const handleVerify = async (tokenToUse?: string) => {
    const code = (tokenToUse || otpCode).trim();
    if (!email.trim() || !code) {
      setErrorMsg('Please enter both your email address and 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await authApi.verifyEmail(email.trim(), code);
      setSuccessMsg(res.message || 'Email verified successfully!');
      if (res.user) {
        updateUser(res.user);
      }
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Invalid or expired verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      setErrorMsg('Please enter your email address first.');
      return;
    }
    setResendStatus('Sending fresh verification code...');
    try {
      await authApi.requestOtp(email.trim());
      setResendStatus('Fresh 6-digit code has been dispatched to your email!');
      setTimeout(() => setResendStatus(null), 4000);
    } catch (err: any) {
      setResendStatus(err.response?.data?.detail || 'Failed to resend code.');
    }
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background Radial Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-brand-600/15 blur-[160px] rounded-full pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/90 backdrop-blur-2xl border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-6 relative z-10">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white mx-auto shadow-lg shadow-brand-600/30">
            <Mail className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">Verify Your Email Address</h2>
          <p className="text-xs text-slate-400 font-medium">
            We sent a 6-digit confirmation code to activate your CA Practice workspace.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleVerify();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
              Official Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. partner@ca-firm.com"
              required
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-white focus:outline-none focus:border-brand-500 font-mono transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
              6-Digit Email Verification Code
            </label>
            <input
              type="text"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              onPaste={(e) => {
                e.preventDefault();
                const p = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                setOtpCode(p);
              }}
              placeholder="••••••"
              required
              className="w-full px-4 py-3.5 bg-slate-950 border border-slate-800 rounded-2xl text-center text-2xl font-black font-mono tracking-widest text-brand-400 focus:outline-none focus:border-brand-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-black text-sm shadow-xl shadow-brand-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Confirm & Activate Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="pt-2 text-center space-y-3">
          {resendStatus ? (
            <p className="text-xs text-brand-400 font-mono font-bold animate-pulse">{resendStatus}</p>
          ) : (
            <button
              onClick={handleResend}
              className="text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Didn't receive email? <span className="text-brand-400 underline">Resend Code</span>
            </button>
          )}

          <div>
            <button
              onClick={onBackToLogin}
              className="text-xs text-slate-500 hover:text-slate-300 font-bold transition-colors"
            >
              ← Back to Sign In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
