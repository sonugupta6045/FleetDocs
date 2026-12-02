import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/alerts';
import { cn } from '@/lib/utils';

interface NotificationsPanelProps {
  open: boolean;
  onClose: () => void;
}

function formatTimeAgo(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function NotificationsPanel({ open, onClose }: NotificationsPanelProps) {
  const queryClient = useQueryClient();

  const notifQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: () => listNotifications(0, 20),
    enabled: open,
  });

  const markAllMutation = useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markOneMutation = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  if (!open) return null;

  const items = notifQuery.data?.items ?? [];
  const unreadCount = notifQuery.data?.unreadCount ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 sm:inset-auto sm:right-6 sm:top-16 sm:w-[400px]"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
    >
      <div className="h-full sm:h-auto sm:max-h-[80vh] bg-white sm:rounded-[8px] border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">Notifications</h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[#1F4E79] text-white">
                {unreadCount} New
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllMutation.mutate()}
                disabled={markAllMutation.isPending}
                className="min-h-[36px] px-2.5 rounded-[8px] text-xs font-semibold text-[#0F766E] hover:bg-teal-50 inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all as read</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[8px] text-slate-500 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {notifQuery.isLoading ? (
            <div className="p-6 text-center text-sm text-slate-500">Loading notifications...</div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Bell className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-base font-semibold text-slate-800">You&apos;re all caught up.</p>
              <p className="text-sm text-slate-500">No compliance notifications right now.</p>
            </div>
          ) : (
            items.map((n) => (
              <div
                key={n.id}
                className={cn(
                  'p-4 flex items-start gap-3 transition-colors',
                  !n.isRead ? 'bg-blue-50/40' : 'bg-white',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'w-2.5 h-2.5 rounded-full mt-1.5 shrink-0',
                    !n.isRead ? 'bg-[#1F4E79]' : 'bg-transparent',
                  )}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                    <span className="text-xs text-slate-500 whitespace-nowrap">
                      {formatTimeAgo(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                  <div className="mt-2 flex items-center gap-3">
                    {n.link && (
                      <Link
                        to={n.link}
                        onClick={() => {
                          if (!n.isRead) markOneMutation.mutate(n.id);
                          onClose();
                        }}
                        className="text-xs font-semibold text-[#1F4E79] hover:underline"
                      >
                        View details →
                      </Link>
                    )}
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => markOneMutation.mutate(n.id)}
                        className="text-xs font-medium text-slate-500 hover:text-slate-800"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 text-center">
          <Link
            to="/alerts"
            onClick={onClose}
            className="text-sm font-semibold text-[#1F4E79] hover:underline"
          >
            View all alerts →
          </Link>
        </div>
      </div>
    </div>
  );
}
