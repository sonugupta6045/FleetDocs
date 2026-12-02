import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, UserPlus, X } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { formatIstDate } from '@/lib/format';
import {
  inviteUser,
  listAdminUsers,
  updateUserRole,
  updateUserStatus,
  type AdminUserDto,
} from '@/lib/settings';
import { cn } from '@/lib/utils';

export function UsersSettingsPage() {
  const queryClient = useQueryClient();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'USER' | 'ADMIN'>('USER');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => listAdminUsers(),
  });

  const inviteMutation = useMutation({
    mutationFn: () => inviteUser({ fullName: fullName.trim(), email: email.trim(), role }),
    onSuccess: (res) => {
      setInviteOpen(false);
      setFullName('');
      setEmail('');
      setRole('USER');
      setInviteError(null);
      setInviteSuccess(`Invite sent to ${res.user.email} (valid for 48 hours).`);
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => {
      setInviteError(err instanceof ApiError ? err.message : 'Failed to invite user');
    },
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, nextRole }: { id: string; nextRole: 'ADMIN' | 'USER' }) =>
      updateUserRole(id, nextRole),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : 'Unable to update role');
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateUserStatus(id, isActive),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : 'Unable to update user status');
    },
  });

  const users = usersQuery.data ?? [];

  return (
    <div className="bg-white rounded-[8px] border border-slate-200 overflow-hidden">
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Team Members &amp; Access</h2>
          <p className="text-sm text-slate-600">
            Invite team members, manage roles, and activate or deactivate accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setInviteError(null);
            setInviteOpen(true);
          }}
          className="min-h-[44px] px-4 rounded-[8px] bg-[#1F4E79] text-white text-sm font-semibold hover:bg-[#184066] inline-flex items-center gap-2 shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>+ Invite user</span>
        </button>
      </div>

      {inviteSuccess && (
        <div className="m-4 p-3 rounded-[8px] bg-emerald-50 border border-emerald-200 text-sm text-[#15803D] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{inviteSuccess}</span>
        </div>
      )}

      {actionError && (
        <div className="m-4 p-3 rounded-[8px] bg-red-50 border border-red-200 text-sm text-[#B91C1C] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {usersQuery.isLoading ? (
        <div className="p-8 text-center text-slate-500">Loading users...</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Last Login</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {users.map((u: AdminUserDto) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{u.fullName}</div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      aria-label={`Role for ${u.fullName}`}
                      value={u.role}
                      onChange={(e) =>
                        roleMutation.mutate({
                          id: u.id,
                          nextRole: e.target.value as 'ADMIN' | 'USER',
                        })
                      }
                      className="min-h-[36px] px-2.5 rounded-[8px] border border-slate-200 bg-white text-xs font-semibold text-slate-800"
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="USER">USER</option>
                    </select>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={cn(
                        'px-2.5 py-1 rounded-full text-xs font-semibold',
                        u.isActive
                          ? 'bg-emerald-50 text-[#15803D]'
                          : 'bg-slate-100 text-slate-600',
                      )}
                    >
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{formatIstDate(u.lastLoginAt)}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        statusMutation.mutate({ id: u.id, isActive: !u.isActive })
                      }
                      className={cn(
                        'min-h-[36px] px-3 rounded-[8px] text-xs font-semibold border',
                        u.isActive
                          ? 'border-red-200 text-[#B91C1C] hover:bg-red-50'
                          : 'border-emerald-200 text-[#15803D] hover:bg-emerald-50',
                      )}
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-user-title"
        >
          <div className="w-full max-w-md bg-white rounded-[8px] border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="invite-user-title" className="text-lg font-bold text-slate-900">
                Invite User
              </h3>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                aria-label="Close"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[8px] text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {inviteError && (
              <p className="text-sm text-[#B91C1C] bg-red-50 p-2.5 rounded-[8px]">{inviteError}</p>
            )}

            <div>
              <label htmlFor="invName" className="block text-sm font-medium text-slate-800 mb-1">
                Full Name
              </label>
              <input
                id="invName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Sunil Kadam"
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base"
              />
            </div>

            <div>
              <label htmlFor="invEmail" className="block text-sm font-medium text-slate-800 mb-1">
                Email
              </label>
              <input
                id="invEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sunil@sailogistics.in"
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base"
              />
            </div>

            <div>
              <label htmlFor="invRole" className="block text-sm font-medium text-slate-800 mb-1">
                Role
              </label>
              <select
                id="invRole"
                value={role}
                onChange={(e) => setRole(e.target.value as 'USER' | 'ADMIN')}
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 bg-white text-base"
              >
                <option value="USER">USER (Owner)</option>
                <option value="ADMIN">ADMIN (Developer)</option>
              </select>
            </div>

            <p className="text-xs text-slate-500">
              An invitation email with a one-time setup link valid for 48 hours will be sent.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 text-slate-700 font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => inviteMutation.mutate()}
                disabled={inviteMutation.isPending}
                className="min-h-[44px] px-4 rounded-[8px] bg-[#1F4E79] text-white font-semibold"
              >
                {inviteMutation.isPending ? 'Sending...' : 'Send Invite'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
