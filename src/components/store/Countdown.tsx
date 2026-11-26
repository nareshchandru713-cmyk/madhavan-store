"use client";

import { Clock } from "lucide-react";
import { useEffect, useState } from "react";

function msToMidnightIST(): number {
  const now = Date.now();
  const istOffset = 5.5 * 3600_000;
  const ist = new Date(now + istOffset);
  const midnight = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + 1) - istOffset;
  return Math.max(0, midnight - now);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "Deals end in hh:mm:ss" — counts down to midnight IST. */
export function Countdown() {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setMs(msToMidnightIST());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  const total = Math.floor((ms ?? 0) / 1000);
  const label = ms == null ? "--:--:--" : `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-rose-200" suppressHydrationWarning>
      <Clock size={13} /> Ends in <span className="tabular-nums">{label}</span>
    </span>
  );
}
