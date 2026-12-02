import { Lock } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AccessRestrictedPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-[8px] shadow-sm p-8 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-[8px] bg-red-50 text-[#B91C1C] border border-red-200 mb-4">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Access restricted</h1>
        <p className="text-base text-slate-600 mb-6">
          You do not have permission to view this page. Only administrators can access Settings.
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center justify-center min-h-[44px] px-6 bg-[#1F4E79] hover:bg-[#163a5c] text-white font-semibold text-base rounded-[8px] transition-colors"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
