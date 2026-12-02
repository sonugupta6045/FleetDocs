import { LayoutDashboard, SearchX, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-[8px] border border-slate-200 p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-blue-50 text-[#1F4E79] flex items-center justify-center mx-auto">
          <SearchX className="w-8 h-8" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <span className="inline-block px-2.5 py-0.5 rounded bg-blue-50 text-xs font-bold text-[#1F4E79]">
            ERROR 404
          </span>
          <h1 className="text-2xl font-bold text-slate-900">Page Not Found</h1>
          <p className="text-base text-slate-600">
            The page or document you&apos;re looking for doesn&apos;t exist, has been archived, or the link
            may have expired.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/dashboard"
            className="w-full sm:w-auto min-h-[44px] px-5 rounded-[8px] bg-[#1F4E79] text-white font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#184066]"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Go to Dashboard</span>
          </Link>
          <Link
            to="/vehicles"
            className="w-full sm:w-auto min-h-[44px] px-5 rounded-[8px] border border-slate-300 bg-white text-slate-800 font-medium inline-flex items-center justify-center gap-2 hover:bg-slate-50"
          >
            <Truck className="w-4 h-4" />
            <span>View All Vehicles</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
