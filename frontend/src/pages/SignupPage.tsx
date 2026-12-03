import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const signupSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(255, 'Full name must be at most 255 characters'),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    phone: z
      .string()
      .trim()
      .transform((val) => val.replace(/[\s-]+/g, '').replace(/^\+91/, ''))
      .refine((val) => /^\d{10}$/.test(val), 'Enter a valid 10-digit mobile number'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type SignupFormValues = z.infer<typeof signupSchema>;

export function SignupPage() {
  const { user, signup } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values: SignupFormValues) => {
    setServerError(null);
    try {
      await signup({
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        let mapped = false;
        for (const fe of err.fieldErrors) {
          if (
            fe.field === 'name' ||
            fe.field === 'email' ||
            fe.field === 'phone' ||
            fe.field === 'password'
          ) {
            setError(fe.field, { message: fe.message });
            mapped = true;
          }
        }
        if (!mapped) {
          setServerError(err.message);
        }
      } else {
        setServerError('Unable to create account right now. Please try again.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col justify-between text-slate-800 antialiased">
      <header className="w-full px-6 py-4 flex items-center justify-between">
        <Link to="/login" className="flex items-center gap-2.5">
          <img src="/logo.svg" alt="FleetDocs" className="w-9 h-9 shrink-0" />
          <span className="text-xl font-bold tracking-tight text-[#1F4E79]">FleetDocs</span>
        </Link>

        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
          Compliance System Online
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-[460px] bg-white border border-slate-200 rounded-[12px] shadow-sm p-8 sm:p-10">
          <div className="text-center mb-7">
            <img src="/logo.svg" alt="FleetDocs" className="w-16 h-16 mx-auto mb-3" />
            <h1 className="text-2xl font-bold tracking-tight text-[#1F4E79]">
              Create your FleetDocs account
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Track vehicles, drivers, and compliance renewals in one place.
            </p>
          </div>

          {serverError && (
            <div
              className="mb-6 p-3.5 bg-red-50 border border-red-300 rounded-[8px] flex items-start gap-2.5 text-[#B91C1C] text-sm"
              role="alert"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span className="font-medium leading-tight">{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="signup-name" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Rajesh Sharma"
                className="w-full px-3.5 min-h-[44px] text-base text-slate-800 bg-white border border-slate-300 rounded-[8px] focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-[#0F766E]"
                aria-invalid={Boolean(errors.name)}
                {...register('name')}
              />
              {errors.name && <p className="text-xs text-[#B91C1C] mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="signup-email" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="e.g. name@transport.in"
                className="w-full px-3.5 min-h-[44px] text-base text-slate-800 bg-white border border-slate-300 rounded-[8px] focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-[#0F766E]"
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="signup-phone" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Mobile Number
              </label>
              <div className="flex items-stretch">
                <span className="inline-flex items-center px-3 rounded-l-[8px] border border-r-0 border-slate-300 bg-slate-50 text-sm font-semibold text-slate-600">
                  +91
                </span>
                <input
                  id="signup-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="98200 11223"
                  className="flex-1 px-3.5 min-h-[44px] text-base text-slate-800 bg-white border border-slate-300 rounded-r-[8px] focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-[#0F766E]"
                  aria-invalid={Boolean(errors.phone)}
                  {...register('phone')}
                />
              </div>
              {errors.phone && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.phone.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="signup-password" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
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

            <div>
              <label
                htmlFor="signup-confirm-password"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="signup-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  className="w-full pl-3.5 pr-12 min-h-[44px] text-base text-slate-800 bg-white border border-slate-300 rounded-[8px] focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-[#0F766E]"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  {...register('confirmPassword')}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute inset-y-0 right-0 min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-800 focus:outline-none"
                >
                  {showConfirmPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.confirmPassword.message}</p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[44px] px-4 bg-[#1F4E79] hover:bg-[#163a5c] disabled:opacity-60 text-white font-semibold text-base rounded-[8px] shadow-sm transition-colors flex items-center justify-center gap-2"
              >
                <span>{isSubmitting ? 'Creating account...' : 'Create account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          <p className="mt-4 text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
            <span>Email and mobile number cannot be changed after sign up.</span>
          </p>

          <div className="mt-5 pt-5 border-t border-slate-100 flex items-center justify-between text-sm">
            <span className="text-slate-600">Already have an account?</span>
            <Link to="/login" className="font-semibold text-[#1F4E79] hover:underline">
              Log in
            </Link>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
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
