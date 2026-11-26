import Link from "next/link";
import { SITE } from "@/lib/site";

export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#146577" />
      <path d="M32 8C47 21 49 39 32 56 15 39 17 21 32 8Z" fill="#39b9c8" />
      <ellipse cx="32" cy="35" rx="10" ry="13" fill="#fbbf24" />
      <ellipse cx="32" cy="36" rx="6.6" ry="9" fill="#1d4ed8" />
      <ellipse cx="32" cy="37.5" rx="3.4" ry="5" fill="#082c38" />
    </svg>
  );
}

export function Logo({ href = "/", tone = "dark" }: { href?: string; tone?: "dark" | "light" }) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-2" aria-label={`${SITE.name} home`}>
      <LogoMark />
      <span className={`text-xl font-extrabold tracking-tight ${tone === "light" ? "text-white" : "text-brand-900"}`}>
        {SITE.name.toLowerCase()}
        <span className="text-marigold-500">.</span>
      </span>
    </Link>
  );
}
