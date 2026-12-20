export function SkeletonCard() {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 animate-pulse">
      <div className="flex items-center gap-3.5 mb-4">
        <div className="w-11 h-11 rounded-lg bg-slate-200 shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="h-3.5 bg-slate-200 rounded w-1/3" />
          <div className="h-3 bg-slate-100 rounded w-1/4" />
        </div>
      </div>
      <div className="h-5 bg-slate-200 rounded w-3/4 mb-3" />
      <div className="h-3 bg-slate-100 rounded w-2/3 mb-4" />
      <div className="h-3.5 bg-slate-100 rounded w-full mb-2" />
      <div className="h-3.5 bg-slate-100 rounded w-5/6 mb-6" />
      <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
        <div className="h-4 bg-slate-200 rounded w-24" />
        <div className="h-8 bg-slate-200 rounded-lg w-24" />
      </div>
    </div>
  );
}
