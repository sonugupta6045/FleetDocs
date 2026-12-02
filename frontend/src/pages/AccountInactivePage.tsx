import { Mail, UserX } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';

export function AccountInactivePage() {
  const { clearInactiveFlag } = useAuth();
  const navigate = useNavigate();

  const handleBackToLogin = () => {
    clearInactiveFlag();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-[8px] shadow-sm p-8 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-[8px] bg-amber-50 text-[#B45309] border border-amber-200 mb-4">
          <UserX className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Account inactive</h1>
        <p className="text-base text-slate-600 mb-5">
          Your FleetDocs account has been deactivated. Please contact your administrator to restore
          access.
        </p>
        <div className="bg-[#F7F8FA] border border-slate-200 rounded-[8px] p-4 mb-6 text-sm text-slate-700 flex items-center justify-center gap-2">
          <Mail className="w-4 h-4 text-[#1F4E79] shrink-0" />
          <span>Administrator: admin@fleetdocs.in</span>
        </div>
        <button
          type="button"
          onClick={handleBackToLogin}
          className="w-full min-h-[44px] px-6 bg-[#1F4E79] hover:bg-[#163a5c] text-white font-semibold text-base rounded-[8px] transition-colors"
        >
          Back to login
        </button>
      </div>
    </div>
  );
}
