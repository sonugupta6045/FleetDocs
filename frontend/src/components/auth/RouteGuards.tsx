import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { AccessRestrictedPage } from '@/pages/AccessRestrictedPage';

export function ProtectedRoute() {
  const { user, isLoading, isInactiveAccount } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center text-base text-slate-600">
        Loading...
      </div>
    );
  }

  if (isInactiveAccount) {
    return <Navigate to="/account-inactive" replace />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export function AdminRoute() {
  const { user } = useAuth();

  if (!user || user.role !== 'ADMIN') {
    return <AccessRestrictedPage />;
  }

  return <Outlet />;
}
