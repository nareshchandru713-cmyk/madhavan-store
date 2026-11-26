import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Banner } from "@/lib/data/types";

type Size = "wide" | "card" | "compact";

const ASPECT: Record<Size, string> = {
  wide: "aspect-[16/10] sm:aspect-[16/6] lg:aspect-[16/5]",
  card: "aspect-[16/10] sm:aspect-[16/8]",
  compact: "aspect-[16/9] lg:aspect-auto lg:h-full",
};

export function PromoBanner({ banner, size = "card", headingLevel = "h3" }: { banner: Banner; size?: Size; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  return (
    <Link
      href={banner.ctaHref}
      className={`group relative block overflow-hidden rounded-3xl bg-slate-900 shadow-card ${ASPECT[size]}`}
      aria-label={`${banner.title} — ${banner.ctaLabel}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={banner.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[80%_center] transition duration-500 group-hover:scale-[1.02]" />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-950/25 to-transparent" />
      <div className={`relative flex h-full flex-col justify-center ${size === "wide" ? "p-6 sm:p-10" : "p-5 sm:p-7"} max-w-[68%] sm:max-w-[58%]`}>
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-marigold-200">{banner.eyebrow}</span>
        <Heading className={`mt-1.5 font-extrabold leading-tight text-white ${size === "wide" ? "text-2xl sm:text-4xl" : "text-lg sm:text-2xl"}`}>{banner.title}</Heading>
        <p className={`mt-1.5 text-slate-100/90 ${size === "wide" ? "text-sm sm:text-base" : "line-clamp-2 text-xs sm:text-sm"}`}>{banner.subtitle}</p>
        <span className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-900 transition group-hover:bg-marigold-300 sm:text-sm">
          {banner.ctaLabel} <ArrowRight size={14} />
        </span>
      </div>
    </Link>
  );
}
