import type { BannerMotif } from "@/lib/art";

export type BannerPlacement = "hero" | "category" | "seasonal" | "campaign" | "new_arrivals";
export type Season = "yearend" | "spring" | "midyear" | "festive";

export type BannerItem = { sku: string; x: number; y: number; scale: number };

export type BannerDef = {
  slug: string;
  placement: BannerPlacement;
  categorySlug?: string;
  season?: Season;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  theme: "dark" | "light";
  sortOrder: number;
  art: { from: string; to: string; motif: BannerMotif; accent: string; items: BannerItem[] };
};

export const bannerImagePath = (slug: string) => `/images/banners/${slug}.svg`;

/** Three products: two behind, one in front, kept in the right ~45% of the 1600 × 640 canvas so overlay text stays clear. */
function trio(back1: string, back2: string, front: string): BannerItem[] {
  return [
    { sku: back1, x: 850, y: 214, scale: 0.52 },
    { sku: back2, x: 1188, y: 214, scale: 0.52 },
    { sku: front, x: 990, y: 176, scale: 0.62 },
  ];
}

function duo(a: string, b: string): BannerItem[] {
  return [
    { sku: a, x: 960, y: 196, scale: 0.56 },
    { sku: b, x: 1222, y: 236, scale: 0.5 },
  ];
}

export const SEASONS: Record<
  Season,
  { label: string; code: string; months: number[]; startMonth: number; startDay: number; endMonth: number; endDay: number }
> = {
  // months are 0-based (0 = January)
  yearend: { label: "Year-End Sale", code: "YEAREND20", months: [10, 11, 0], startMonth: 10, startDay: 15, endMonth: 0, endDay: 5 },
  spring: { label: "Spring Savings Sale", code: "SPRING20", months: [1, 2, 3], startMonth: 1, startDay: 1, endMonth: 3, endDay: 30 },
  midyear: { label: "Mid-Year Sale", code: "MIDYEAR20", months: [4, 5, 6], startMonth: 4, startDay: 1, endMonth: 6, endDay: 31 },
  festive: { label: "Festive Sale", code: "FESTIVE20", months: [7, 8, 9], startMonth: 7, startDay: 1, endMonth: 9, endDay: 31 },
};

export function seasonFor(date: Date): Season {
  const m = date.getMonth();
  return (Object.keys(SEASONS) as Season[]).find((s) => SEASONS[s].months.includes(m)) ?? "yearend";
}

/** Start and end dates of the season window that contains `date`. */
export function seasonWindow(season: Season, date: Date): { start: Date; end: Date } {
  const s = SEASONS[season];
  const year = date.getFullYear();
  let startYear = year;
  let endYear = year;
  if (s.endMonth < s.startMonth) {
    // window crosses the new year
    if (date.getMonth() <= s.endMonth) startYear = year - 1;
    else endYear = year + 1;
  }
  return {
    start: new Date(startYear, s.startMonth, s.startDay, 0, 0, 0),
    end: new Date(endYear, s.endMonth, s.endDay, 23, 59, 59),
  };
}

const fmtDay = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function seasonalHero(season: Season, end: Date): BannerDef {
  const s = SEASONS[season];
  const art: Record<Season, BannerDef["art"]> = {
    yearend: { from: "#1e1b4b", to: "#6d28d9", motif: "snow", accent: "#fbbf24", items: trio("EL-HOM-001", "CL-JKT-001", "EL-HPH-001") },
    spring: { from: "#831843", to: "#f472b6", motif: "sparkle", accent: "#fde68a", items: trio("CL-DRS-002", "EL-SWT-002", "CL-ACC-002") },
    midyear: { from: "#0c4a6e", to: "#0ea5e9", motif: "rain", accent: "#fde68a", items: trio("EL-LAP-001", "HH-DET-001", "EL-SPK-001") },
    festive: { from: "#7c2d12", to: "#ea580c", motif: "diya", accent: "#fde68a", items: trio("HH-LGT-002", "HH-DEC-001", "EL-SPH-001") },
  };
  return {
    slug: `hero-${season}`,
    placement: "hero",
    season,
    eyebrow: `${s.label} · Ends ${fmtDay(end)}`,
    title: "Up to 50% off across the store",
    subtitle: `Extra 20% off (up to ₹1,000) on orders above ₹1,999 with code ${s.code}`,
    ctaLabel: "Shop the sale",
    ctaHref: "/deals",
    theme: "dark",
    sortOrder: 0,
    art: art[season],
  };
}

function seasonalBanner(season: Season): BannerDef {
  const defs: Record<Season, Omit<BannerDef, "slug" | "placement" | "season" | "sortOrder" | "theme">> = {
    yearend: {
      eyebrow: "Winter wardrobe",
      title: "Layer up for the season",
      subtitle: "Hoodies, puffer jackets and flannel shirts from ₹999",
      ctaLabel: "Shop winterwear",
      ctaHref: "/search?q=winter",
      art: { from: "#0f172a", to: "#334155", motif: "snow", accent: "#93c5fd", items: trio("CL-MSH-002", "CL-HOD-002", "CL-HOD-001") },
    },
    spring: {
      eyebrow: "Summer-ready",
      title: "Light layers for warm days",
      subtitle: "Cotton dresses, tees and sunglasses from ₹449",
      ctaLabel: "Shop summer styles",
      ctaHref: "/category/clothing",
      art: { from: "#92400e", to: "#f59e0b", motif: "sun", accent: "#fef3c7", items: trio("CL-TSH-002", "CL-ACC-002", "CL-DRS-002") },
    },
    midyear: {
      eyebrow: "Monsoon home care",
      title: "Fresh, clean and dry all season",
      subtitle: "Floor cleaners, detergents and quick-dry towels",
      ctaLabel: "Shop home care",
      ctaHref: "/category/household",
      art: { from: "#134e4a", to: "#0d9488", motif: "rain", accent: "#ccfbf1", items: trio("HH-DET-001", "HH-BTH-002", "HH-CLN-001") },
    },
    festive: {
      eyebrow: "Festive décor",
      title: "Light up every corner",
      subtitle: "String lights, cushions and décor to celebrate in style",
      ctaLabel: "Shop festive décor",
      ctaHref: "/category/household?sub=home-decor",
      art: { from: "#4c0519", to: "#be123c", motif: "diya", accent: "#fde68a", items: trio("HH-DEC-002", "HH-DEC-001", "HH-LGT-002") },
    },
  };
  return { slug: `seasonal-${season}`, placement: "seasonal", season, sortOrder: 0, theme: "dark", ...defs[season] };
}

const STATIC_BANNERS: BannerDef[] = [
  {
    slug: "hero-electronics",
    placement: "hero",
    eyebrow: "Big Tech Days",
    title: "Smart tech, smarter prices",
    subtitle: "Phones, laptops, audio and wearables from ₹699 — up to 50% off",
    ctaLabel: "Explore electronics",
    ctaHref: "/category/electronics",
    theme: "dark",
    sortOrder: 1,
    art: { from: "#0b1e4a", to: "#1d4ed8", motif: "rings", accent: "#38bdf8", items: trio("EL-LAP-001", "EL-SWT-001", "EL-SPH-001") },
  },
  {
    slug: "hero-groceries",
    placement: "hero",
    eyebrow: "Monthly pantry",
    title: "Groceries, delivered fresh",
    subtitle: "Atta, rice, dals, oils and more — free delivery on orders above ₹499",
    ctaLabel: "Stock up now",
    ctaHref: "/category/groceries",
    theme: "dark",
    sortOrder: 2,
    art: { from: "#064e3b", to: "#15803d", motif: "leaf", accent: "#facc15", items: trio("GR-WHF-001", "GR-OIL-001", "GR-RIC-001") },
  },
  {
    slug: "category-electronics",
    placement: "category",
    categorySlug: "electronics",
    eyebrow: "Electronics",
    title: "Upgrade your everyday tech",
    subtitle: "Top deals on smartphones, audio, laptops and more",
    ctaLabel: "Shop electronics",
    ctaHref: "/category/electronics",
    theme: "dark",
    sortOrder: 1,
    art: { from: "#1e3a8a", to: "#3b82f6", motif: "dots", accent: "#93c5fd", items: trio("EL-SPK-001", "EL-HPH-002", "EL-HPH-001") },
  },
  {
    slug: "category-clothing",
    placement: "category",
    categorySlug: "clothing",
    eyebrow: "Fashion",
    title: "New season, new styles",
    subtitle: "Shirts, dresses, denim and sneakers — up to 50% off",
    ctaLabel: "Shop fashion",
    ctaHref: "/category/clothing",
    theme: "dark",
    sortOrder: 2,
    art: { from: "#831843", to: "#db2777", motif: "sparkle", accent: "#fbcfe8", items: trio("CL-MSH-001", "CL-SHO-001", "CL-DRS-001") },
  },
  {
    slug: "category-groceries",
    placement: "category",
    categorySlug: "groceries",
    eyebrow: "Grocery savings",
    title: "Save more on monthly staples",
    subtitle: "Extra 15% off groceries above ₹600 with code GROCERY15",
    ctaLabel: "Shop groceries",
    ctaHref: "/category/groceries",
    theme: "dark",
    sortOrder: 3,
    art: { from: "#14532d", to: "#22c55e", motif: "leaf", accent: "#fef08a", items: trio("GR-PUL-001", "GR-BEV-001", "GR-WHF-001") },
  },
  {
    slug: "category-household",
    placement: "category",
    categorySlug: "household",
    eyebrow: "Household essentials",
    title: "Everything your home needs",
    subtitle: "Cleaners, cookware, storage and décor from ₹99",
    ctaLabel: "Shop household",
    ctaHref: "/category/household",
    theme: "dark",
    sortOrder: 4,
    art: { from: "#78350f", to: "#f59e0b", motif: "waves", accent: "#fef3c7", items: trio("HH-STO-001", "HH-CLN-001", "HH-KIT-001") },
  },
  {
    slug: "campaign-flat150",
    placement: "campaign",
    eyebrow: "Limited-time offer",
    title: "Flat ₹150 off",
    subtitle: "On orders above ₹999. Use code FLAT150 at checkout.",
    ctaLabel: "Shop deals",
    ctaHref: "/deals",
    theme: "dark",
    sortOrder: 1,
    art: { from: "#155e75", to: "#06b6d4", motif: "sparkle", accent: "#fef08a", items: duo("EL-SPK-002", "CL-ACC-001") },
  },
  {
    slug: "campaign-welcome",
    placement: "campaign",
    eyebrow: "New here?",
    title: "10% off your first order",
    subtitle: "Use code WELCOME10 — up to ₹250 off on orders above ₹499.",
    ctaLabel: "Create an account",
    ctaHref: "/register",
    theme: "dark",
    sortOrder: 2,
    art: { from: "#9a3412", to: "#f97316", motif: "rings", accent: "#fed7aa", items: duo("HH-DEC-001", "GR-BIS-001") },
  },
  {
    slug: "new-arrivals",
    placement: "new_arrivals",
    eyebrow: "Just landed",
    title: "New arrivals this week",
    subtitle: "Fresh drops across fashion, tech and home",
    ctaLabel: "See what's new",
    ctaHref: "/new-arrivals",
    theme: "dark",
    sortOrder: 1,
    art: { from: "#312e81", to: "#6366f1", motif: "sparkle", accent: "#c7d2fe", items: trio("CL-JKT-001", "HH-STO-002", "EL-SWT-002") },
  },
];

/** Every banner design, for asset generation (all seasons). */
export function allBannerDefs(reference = new Date()): BannerDef[] {
  const seasonal = (Object.keys(SEASONS) as Season[]).flatMap((season) => {
    const { end } = seasonWindow(season, reference);
    return [seasonalHero(season, end), seasonalBanner(season)];
  });
  return [...seasonal, ...STATIC_BANNERS];
}

/** Banners that should be live for the given date (current season + evergreen). */
export function activeBannerDefs(date: Date): Array<BannerDef & { startsAt?: Date; endsAt?: Date }> {
  const season = seasonFor(date);
  const { start, end } = seasonWindow(season, date);
  return [
    { ...seasonalHero(season, end), startsAt: start, endsAt: end },
    { ...seasonalBanner(season), startsAt: start, endsAt: end },
    ...STATIC_BANNERS,
  ];
}
