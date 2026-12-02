import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { getAlertSchedule, updateAlertSchedule } from '@/lib/settings';

const OFFSET_OPTIONS = [60, 45, 30, 15, 7, 1];

export function AlertScheduleSettingsPage() {
  const queryClient = useQueryClient();
  const scheduleQuery = useQuery({
    queryKey: ['alert-schedule'],
    queryFn: () => getAlertSchedule(),
  });

  const [offsets, setOffsets] = useState<number[]>([30, 15, 7, 1]);
  const [summaryTime, setSummaryTime] = useState('08:00');
  const [quietEnabled, setQuietEnabled] = useState(true);
  const [quietStart, setQuietStart] = useState('08:00');
  const [quietEnd, setQuietEnd] = useState('20:00');
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!scheduleQuery.data) return;
    setOffsets(scheduleQuery.data.defaultReminderDays);
    setSummaryTime(scheduleQuery.data.dailySummaryTime);
    setQuietEnabled(scheduleQuery.data.quietHoursEnabled);
    setQuietStart(scheduleQuery.data.quietHoursStart);
    setQuietEnd(scheduleQuery.data.quietHoursEnd);
  }, [scheduleQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      updateAlertSchedule({
        defaultReminderDays: offsets,
        dailySummaryTime: summaryTime,
        quietHoursEnabled: quietEnabled,
        quietHoursStart: quietStart,
        quietHoursEnd: quietEnd,
      }),
    onSuccess: () => {
      setSavedBanner(true);
      void queryClient.invalidateQueries({ queryKey: ['alert-schedule'] });
    },
  });

  const toggleOffset = (day: number) => {
    setSavedBanner(false);
    setOffsets((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => b - a),
    );
  };

  return (
    <div className="bg-white rounded-[8px] border border-slate-200 p-6 space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Alert Schedule &amp; Quiet Hours</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Configure default reminder offsets, daily summary email time, and email quiet hours (IST).
        </p>
      </div>

      {savedBanner && (
        <div className="p-3 rounded-[8px] bg-emerald-50 border border-emerald-200 text-sm text-[#15803D] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Alert schedule saved and recorded in audit log.</span>
        </div>
      )}

      <div className="space-y-3">
        <span className="block text-sm font-semibold text-slate-800">Default Reminder Offsets</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {OFFSET_OPTIONS.map((day) => (
            <label
              key={day}
              className="flex items-center gap-3 p-3 rounded-[8px] border border-slate-200 bg-[#F7F8FA] cursor-pointer min-h-[44px]"
            >
              <input
                type="checkbox"
                checked={offsets.includes(day)}
                onChange={() => toggleOffset(day)}
                className="w-4 h-4 rounded border-slate-300 text-[#1F4E79]"
              />
              <span className="text-sm font-medium text-slate-900">{day} days before expiry</span>
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="summaryTime" className="block text-sm font-semibold text-slate-800 mb-1.5">
            Daily Summary Time (IST)
          </label>
          <input
            id="summaryTime"
            type="time"
            value={summaryTime}
            onChange={(e) => setSummaryTime(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base"
          />
        </div>

        <div className="space-y-2">
          <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 min-h-[44px]">
            <input
              type="checkbox"
              checked={quietEnabled}
              onChange={(e) => setQuietEnabled(e.target.checked)}
            />
            <span>Enforce Email Window (IST)</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="time"
              aria-label="Allowed email start time"
              disabled={!quietEnabled}
              value={quietStart}
              onChange={(e) => setQuietStart(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-sm disabled:bg-slate-100"
            />
            <span className="text-sm text-slate-500">to</span>
            <input
              type="time"
              aria-label="Allowed email end time"
              disabled={!quietEnabled}
              value={quietEnd}
              onChange={(e) => setQuietEnd(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-200 flex justify-end">
        <button
          type="button"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending || offsets.length === 0}
          className="min-h-[44px] px-5 rounded-[8px] bg-[#1F4E79] text-white font-semibold hover:bg-[#184066] disabled:opacity-50"
        >
          {saveMutation.isPending ? 'Saving...' : 'Save Schedule'}
        </button>
      </div>
    </div>
  );
}
