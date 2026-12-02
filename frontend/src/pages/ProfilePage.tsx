import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckCircle2,
  Clock,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(255, 'Full name must be at most 255 characters'),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

function getInitials(name?: string): string {
  if (!name?.trim()) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatIstDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(d);
}

function formatIstDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(d);
}

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({ name: user.name });
    }
  }, [user, reset]);

  const onSubmit = async (values: ProfileFormValues) => {
    setSavedMessage(null);
    setServerError(null);
    try {
      const updated = await updateProfile({ name: values.name });
      reset({ name: updated.name });
      setSavedMessage('Profile updated successfully.');
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Could not update profile. Please try again.');
      }
    }
  };

  const isAdmin = user?.role === 'ADMIN';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-600 mt-1">
          View your account details from registration and update your editable profile information.
        </p>
      </div>

      {/* Profile Summary Header Card */}
      <div className="bg-white rounded-[12px] border border-slate-200 overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-[#1F4E79] to-[#0F766E]" />
        <div className="px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-3">
            <div className="relative -mt-12 sm:-mt-10 w-20 h-20 rounded-full bg-gradient-to-br from-[#1F4E79] to-[#0F766E] text-white text-2xl font-bold flex items-center justify-center ring-4 ring-white shadow-md shrink-0">
              {getInitials(user?.name)}
              <span
                className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-[#15803D] ring-2 ring-white"
                title="Active"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold text-slate-900 truncate">
                  {user?.name ?? 'User'}
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1F4E79]/10 text-[#1F4E79]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {isAdmin ? 'Administrator' : 'Fleet Owner'} ({user?.role ?? 'USER'})
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-[#15803D]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                  {user?.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-1 truncate">{user?.email ?? '—'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Editable Personal Details */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="bg-white rounded-[12px] border border-slate-200 p-6 space-y-5"
      >
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Personal Details</h3>
          <p className="text-sm text-slate-500">
            Email address and mobile number are locked for account security.
          </p>
        </div>

        {savedMessage && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-[8px] bg-emerald-50 border border-emerald-200 text-sm text-[#15803D]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedMessage}</span>
          </div>
        )}

        {serverError && (
          <div className="px-4 py-3 rounded-[8px] bg-red-50 border border-red-200 text-sm text-[#B91C1C]">
            {serverError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5">
          {/* Editable Full Name */}
          <div>
            <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-name"
                type="text"
                {...register('name')}
                className="w-full pl-10 pr-4 min-h-[44px] rounded-[8px] border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
            {errors.name && (
              <p className="text-xs text-[#B91C1C] mt-1">{errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Locked Email */}
            <div>
              <label htmlFor="profile-email" className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
                <span>Email Address</span>
                <span className="inline-flex items-center gap-1 text-xs font-normal text-slate-500">
                  <Lock className="w-3 h-3" />
                  Locked
                </span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="profile-email"
                  type="email"
                  value={user?.email ?? ''}
                  readOnly
                  disabled
                  className="w-full pl-10 pr-4 min-h-[44px] rounded-[8px] border border-slate-200 bg-slate-50 text-base text-slate-500 cursor-not-allowed"
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">Email cannot be changed after sign up.</p>
            </div>

            {/* Locked Mobile Number */}
            <div>
              <label htmlFor="profile-phone" className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
                <span>Mobile Number</span>
                <span className="inline-flex items-center gap-1 text-xs font-normal text-slate-500">
                  <Lock className="w-3 h-3" />
                  Locked
                </span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="profile-phone"
                  type="text"
                  value={user?.phone || 'Not provided'}
                  readOnly
                  disabled
                  className="w-full pl-10 pr-4 min-h-[44px] rounded-[8px] border border-slate-200 bg-slate-50 text-base text-slate-500 cursor-not-allowed"
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">Mobile number cannot be changed after sign up.</p>
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={!isDirty || isSubmitting}
            className="min-h-[44px] px-5 rounded-[8px] bg-[#1F4E79] text-white text-sm font-semibold hover:bg-[#173b5c] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>

      {/* Read-only Account Metadata */}
      <div className="bg-white rounded-[12px] border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Account Information</h3>
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="p-3.5 rounded-[8px] bg-[#F7F8FA] border border-slate-200/70">
            <dt className="text-xs font-medium text-slate-500">Role</dt>
            <dd className="mt-1 font-semibold text-slate-900">
              {isAdmin ? 'Administrator (ADMIN)' : 'Fleet Owner (USER)'}
            </dd>
          </div>
          <div className="p-3.5 rounded-[8px] bg-[#F7F8FA] border border-slate-200/70">
            <dt className="text-xs font-medium text-slate-500">Member Since</dt>
            <dd className="mt-1 font-semibold text-slate-900">{formatIstDate(user?.createdAt)}</dd>
          </div>
          <div className="p-3.5 rounded-[8px] bg-[#F7F8FA] border border-slate-200/70">
            <dt className="text-xs font-medium text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Last Login (IST)
            </dt>
            <dd className="mt-1 font-semibold text-slate-900">
              {formatIstDateTime(user?.lastLoginAt)}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
