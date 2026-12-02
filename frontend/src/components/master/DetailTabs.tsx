import { cn } from '@/lib/utils';

export type DetailTabKey = 'overview' | 'documents' | 'history' | 'alerts';

interface DetailTabsProps {
  activeTab: DetailTabKey;
  onChange: (tab: DetailTabKey) => void;
  documentCount?: number;
}

const tabs: { key: DetailTabKey; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'documents', label: 'Documents' },
  { key: 'history', label: 'History' },
  { key: 'alerts', label: 'Alerts' },
];

export function DetailTabs({ activeTab, onChange, documentCount }: DetailTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Record sections"
      className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto"
    >
      {tabs.map((tab) => {
        const isActive = tab.key === activeTab;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            className={cn(
              'min-h-[44px] px-4 text-base font-medium border-b-2 whitespace-nowrap transition-colors flex items-center gap-2',
              isActive
                ? 'border-[#1F4E79] text-[#1F4E79] font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900',
            )}
          >
            <span>{tab.label}</span>
            {tab.key === 'documents' && typeof documentCount === 'number' && (
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                {documentCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
