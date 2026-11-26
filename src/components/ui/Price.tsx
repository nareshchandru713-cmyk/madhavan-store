import { formatINR } from "@/lib/money";
import { discountPercent } from "@/lib/pricing";

type Props = {
  sellingPrice: number;
  originalPrice: number;
  size?: "sm" | "md" | "lg";
  showSavings?: boolean;
};

export function Price({ sellingPrice, originalPrice, size = "md", showSavings = false }: Props) {
  const off = discountPercent(originalPrice, sellingPrice);
  const main = size === "lg" ? "text-3xl" : size === "sm" ? "text-base" : "text-lg";
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={`${main} font-extrabold tracking-tight text-slate-900`}>{formatINR(sellingPrice)}</span>
      {off > 0 && (
        <>
          <span className={`${size === "lg" ? "text-base" : "text-xs"} text-slate-500 line-through`} aria-label={`MRP ${formatINR(originalPrice)}`}>
            {formatINR(originalPrice)}
          </span>
          <span className={`${size === "lg" ? "text-base" : "text-xs"} font-bold text-emerald-600`}>{off}% off</span>
        </>
      )}
      {showSavings && off > 0 && (
        <span className="basis-full text-sm font-medium text-emerald-700">You save {formatINR(originalPrice - sellingPrice)}</span>
      )}
    </div>
  );
}
