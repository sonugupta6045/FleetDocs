export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-[8px] border border-slate-200 p-4 h-[108px] space-y-3">
            <div className="h-4 w-24 bg-slate-200 rounded" />
            <div className="h-7 w-16 bg-slate-200 rounded" />
            <div className="h-3 w-20 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-[8px] border border-slate-200 p-5 space-y-4">
          <div className="h-5 w-40 bg-slate-200 rounded" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-slate-100 rounded-[8px]" />
          ))}
        </div>
        <div className="bg-white rounded-[8px] border border-slate-200 p-5 space-y-4">
          <div className="h-5 w-32 bg-slate-200 rounded" />
          <div className="h-11 bg-slate-200 rounded-[8px]" />
          <div className="h-24 bg-slate-100 rounded-[8px]" />
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="p-4 space-y-3 animate-pulse" aria-label="Loading table">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 bg-slate-100 rounded-[8px]" />
      ))}
    </div>
  );
}
