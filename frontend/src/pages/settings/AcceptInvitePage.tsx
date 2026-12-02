import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError } from '@/lib/api';
import { acceptInvite } from '@/lib/settings';

export function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await acceptInvite(token, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to activate account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[8px] border border-slate-200 shadow-sm p-6 space-y-5">
        <div>
          <span className="text-lg font-bold text-[#1F4E79]">FleetDocs</span>
          <h1 className="text-2xl font-bold text-slate-900 mt-2">Set up your account</h1>
          <p className="text-sm text-slate-600 mt-1">
            Choose a password to activate your invited FleetDocs account.
          </p>
        </div>

        {done ? (
          <div className="space-y-4">
            <div className="p-4 rounded-[8px] bg-emerald-50 border border-emerald-200 text-sm text-[#15803D] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Your account is now active.</span>
            </div>
            <Link
              to="/login"
              className="w-full min-h-[44px] rounded-[8px] bg-[#1F4E79] text-white font-semibold flex items-center justify-center"
            >
              Go to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-[8px] bg-red-50 border border-red-200 text-sm text-[#B91C1C] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div>
              <label htmlFor="invitePass" className="block text-sm font-medium text-slate-800 mb-1">
                Password
              </label>
              <input
                id="invitePass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base"
              />
            </div>
            <div>
              <label htmlFor="inviteConfirm" className="block text-sm font-medium text-slate-800 mb-1">
                Confirm Password
              </label>
              <input
                id="inviteConfirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base"
              />
            </div>
            <button
              type="submit"
              disabled={submitting || !token}
              className="w-full min-h-[44px] rounded-[8px] bg-[#1F4E79] text-white font-semibold disabled:opacity-50"
            >
              {submitting ? 'Activating...' : 'Activate Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
