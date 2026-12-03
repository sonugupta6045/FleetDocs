import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { user, isInactiveAccount, login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showForgotNote, setShowForgotNote] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: true,
    },
  });

  if (isInactiveAccount) {
    return <Navigate to="/account-inactive" replace />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'ACCOUNT_INACTIVE') {
          navigate('/account-inactive', { replace: true });
          return;
        }
        setServerError(err.message);
      } else {
        setServerError('Unable to reach the server. Please try again.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col justify-between text-slate-800 antialiased">
      <header className="w-full px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img src="/logo.svg" alt="FleetDocs" className="w-9 h-9 shrink-0" />
          <span className="text-xl font-bold tracking-tight text-[#1F4E79]">FleetDocs</span>
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
          Compliance System Online
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-[440px] bg-white border border-slate-200 rounded-[8px] shadow-sm p-8 sm:p-10">
          <div className="text-center mb-7">
            <img src="/logo.svg" alt="FleetDocs" className="w-16 h-16 mx-auto mb-3" />
            <h1 className="text-2xl font-bold tracking-tight text-[#1F4E79]">FleetDocs</h1>
            <p className="text-sm text-slate-500 mt-1">Fleet Compliance &amp; Document Manager</p>
          </div>

          {serverError && (
            <div
              className="mb-6 p-3.5 bg-red-50 border border-red-300 rounded-[8px] flex items-start gap-2.5 text-[#B91C1C] text-sm"
              role="alert"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-tight">
                {serverError}
                <div className="text-xs font-normal text-red-700/80 mt-0.5">
                  Please check your login credentials and try again.
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="e.g. name@transport.com"
                className="w-full px-3.5 min-h-[44px] text-base text-slate-800 bg-white border border-slate-300 rounded-[8px] focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-[#0F766E]"
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="w-full pl-3.5 pr-12 min-h-[44px] text-base text-slate-800 bg-white border border-slate-300 rounded-[8px] focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-[#0F766E]"
                  aria-invalid={Boolean(errors.password)}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-800 focus:outline-none"
                >
                  {showPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.password.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between pt-1 pb-1">
              <label className="flex items-center gap-2 min-h-[44px] cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-slate-300 accent-[#1F4E79] cursor-pointer"
                  {...register('rememberMe')}
                />
                <span className="text-sm font-medium text-slate-700">Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => setShowForgotNote((prev) => !prev)}
                className="text-sm font-semibold text-[#1F4E79] hover:underline min-h-[44px] px-1"
              >
                Forgot password?
              </button>
            </div>

            {showForgotNote && (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-[8px] p-3">
                Please contact your FleetDocs administrator to reset your password.
              </p>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[44px] px-4 bg-[#1F4E79] hover:bg-[#163a5c] disabled:opacity-60 text-white font-semibold text-base rounded-[8px] shadow-sm transition-colors flex items-center justify-center gap-2"
              >
                <span>{isSubmitting ? 'Logging in...' : 'Log in'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-sm">
            <span className="text-slate-600">Don&apos;t have an account?</span>
            <Link to="/signup" className="font-semibold text-[#1F4E79] hover:underline">
              Create account
            </Link>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-[#0F766E]" />
              Secure session cookies
            </span>
            <span>Need help? Contact Admin</span>
          </div>
        </div>
      </main>

      <footer className="w-full py-4 text-center text-xs text-slate-400">
        <p>© 2026 FleetDocs India. Dedicated fleet compliance management for transport operators.</p>
      </footer>
    </div>
  );
}
