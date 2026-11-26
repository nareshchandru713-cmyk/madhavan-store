import { Star } from "lucide-react";

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} className="absolute inset-0 text-slate-300" fill="currentColor" strokeWidth={0} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star size={size} className="text-amber-400" fill="currentColor" strokeWidth={0} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** Compact rating line. Demo reviews are always disclosed. */
export function RatingSummary({
  avg,
  count,
  demoCount,
  compact = false,
}: {
  avg: number;
  count: number;
  demoCount: number;
  compact?: boolean;
}) {
  if (!count) return <span className="text-xs text-slate-500">No ratings yet</span>;
  const allDemo = demoCount >= count;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-1.5 py-0.5 font-bold text-white">
        {avg.toFixed(1)}
        <Star size={11} fill="currentColor" strokeWidth={0} />
      </span>
      <span>
        ({count.toLocaleString("en-IN")}
        {compact ? ")" : ` rating${count === 1 ? "" : "s"})`}
      </span>
      {demoCount > 0 && (
        <span
          className="rounded bg-amber-100 px-1 py-px text-[10px] font-semibold uppercase tracking-wide text-amber-800"
          title={allDemo ? "All ratings shown are demonstration data" : `${demoCount} of ${count} ratings are demonstration data`}
        >
          {allDemo ? "Demo ratings" : "Incl. demo"}
        </span>
      )}
    </span>
  );
}
