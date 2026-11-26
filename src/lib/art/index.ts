import {
  ArtKind, ArtSpec, Ctx, Drawer, DrawParams, circle, darken, esc, g, lighten, line, path, rect, rng, star, text, textBlock,
} from "./core";
import { electronicsDrawers } from "./electronics";
import { clothingDrawers } from "./clothing";
import { groceryDrawers } from "./grocery";
import { householdDrawers } from "./household";

export type { ArtKind, ArtSpec } from "./core";

const DRAWERS: Record<ArtKind, Drawer> = {
  ...electronicsDrawers,
  ...clothingDrawers,
  ...groceryDrawers,
  ...householdDrawers,
};

export const ART_KINDS = Object.keys(DRAWERS) as ArtKind[];

export type ArtProduct = {
  sku: string;
  name: string;
  brand: string;
  art: ArtSpec;
  /** Category background tint used when the art spec has no `bg`. */
  categoryBg: string;
  categoryName: string;
  highlights: string[];
};

function uid(seed: string): string {
  return "u" + seed.replace(/[^a-zA-Z0-9]/g, "").slice(-14) + Math.floor(rng(seed)() * 1e6).toString(36);
}

function svgDoc(w: number, h: number, c: Ctx, content: string, label: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">` +
    `<title>${esc(label)}</title><defs>${c.defsSvg()}</defs>${content}</svg>\n`
  );
}

function studio(c: Ctx, bg: string, w = 800, h = 800): string {
  return (
    rect(0, 0, w, h, { fill: c.rad([[lighten(bg, 0.7), 0], [lighten(bg, 0.25), 0.62], [bg, 1]], 0.5, 0.4, 0.78) }) +
    circle(w * 0.84, h * 0.16, Math.min(w, h) * 0.2, { fill: "#ffffff", opacity: 0.28 }) +
    circle(w * 0.1, h * 0.88, Math.min(w, h) * 0.15, { fill: "#ffffff", opacity: 0.2 })
  );
}

function params(p: ArtProduct): DrawParams {
  return { ...p.art, brand: p.brand, accent: p.art.accent ?? lighten(p.art.color, 0.4) };
}

/** Product drawing without a background, in the 800 × 800 space. */
export function drawProduct(c: Ctx, p: ArtProduct): string {
  const drawer = DRAWERS[p.art.kind];
  if (!drawer) throw new Error(`No drawer for art kind "${p.art.kind}" (${p.sku})`);
  return drawer(c, params(p));
}

const bgOf = (p: ArtProduct) => p.art.bg ?? p.categoryBg;

/** Main catalogue photo: product on a soft studio backdrop. */
export function renderProductSvg(p: ArtProduct): string {
  const c = new Ctx(uid(p.sku + "main"));
  const content = studio(c, bgOf(p)) + drawProduct(c, p);
  return svgDoc(800, 800, c, content, p.name);
}

/** Second gallery image: "why you'll love it" infographic built from the product highlights. */
export function renderFeatureSvg(p: ArtProduct): string {
  const c = new Ctx(uid(p.sku + "feat"));
  const bg = bgOf(p);
  const dark = luminanceDark(bg);
  const accent = p.art.accent && !isNearWhite(p.art.accent) ? p.art.accent : darken(bg, 0.45);
  let s = rect(0, 0, 800, 800, { fill: c.lin([[lighten(bg, 0.82), 0], [lighten(bg, 0.5), 1]], 0, 0, 1, 1) });
  s += circle(232, 420, 220, { fill: dark ? lighten(bg, 0.25) : "#ffffff", opacity: dark ? 1 : 0.75 });
  s += g(drawProduct(c, p), { transform: "translate(-28 168) scale(0.62)" });
  s += text(470, 150, "WHY YOU'LL LOVE IT", { size: 17, weight: 800, fill: darken(accent, 0.2), anchor: "start", ls: 3 });
  s += rect(470, 166, 64, 5, { rx: 2.5, fill: accent });
  let y = 236;
  for (const h of p.highlights.slice(0, 4)) {
    const block = textBlock(512, y + 8, h, 21, { size: 22, weight: 600, fill: "#1e293b", anchor: "start", lineHeight: 28, maxLines: 3 });
    s += circle(484, y, 17, { fill: accent });
    s += path(`M ${476} ${y} l 6 6 l 11 -12`, { fill: "none", stroke: "#ffffff", strokeWidth: 3.5, strokeLinecap: "round", strokeLinejoin: "round" });
    s += block.svg;
    y = block.endY + 58;
    if (y > 690) break;
  }
  s += rect(40, 712, 720, 52, { rx: 26, fill: "#ffffff", opacity: 0.85 });
  s += text(66, 745, p.brand.toUpperCase(), { size: 17, weight: 800, fill: "#0f172a", anchor: "start", ls: 3 });
  s += text(734, 745, p.categoryName, { size: 15, weight: 600, fill: "#475569", anchor: "end" });
  return svgDoc(800, 800, c, s, `${p.name} – key features`);
}

function luminanceDark(hex: string): boolean {
  const h = hex.replace("#", "");
  const [r, gg, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * gg + 0.114 * b < 110;
}

const isNearWhite = (hex: string) => !luminanceDark(hex) && parseInt(hex.replace("#", "").slice(0, 2), 16) > 235 && parseInt(hex.replace("#", "").slice(4, 6), 16) > 235;

export type Placement = { product: ArtProduct; x: number; y: number; scale: number };

/** Square category tile: three products from the category arranged on a tinted backdrop. */
export function renderCategoryTile(name: string, bg: string, accent: string, items: ArtProduct[]): string {
  const c = new Ctx(uid("tile" + name));
  let s = studio(c, bg);
  s += circle(400, 430, 250, { fill: "#ffffff", opacity: 0.45 });
  s += circle(400, 430, 290, { fill: "none", stroke: accent, strokeWidth: 3, opacity: 0.25, strokeDasharray: "4 10" });
  const layout = [
    { x: -6, y: 196, scale: 0.5 },
    { x: 406, y: 196, scale: 0.5 },
    { x: 136, y: 150, scale: 0.66 },
  ];
  items.slice(0, 3).forEach((item, i) => {
    const l = layout[i];
    s += g(drawProduct(c, item), { transform: `translate(${l.x} ${l.y}) scale(${l.scale})` });
  });
  return svgDoc(800, 800, c, s, `${name} category`);
}

export type BannerMotif = "rings" | "dots" | "snow" | "sun" | "rain" | "diya" | "sparkle" | "leaf" | "waves";

export type BannerArt = {
  slug: string;
  label: string;
  width?: number;
  height?: number;
  from: string;
  to: string;
  motif: BannerMotif;
  accent: string;
  items: Placement[];
  /** Keep the left part calm for the HTML text overlay. */
  textSide?: "left" | "none";
};

function motifLayer(c: Ctx, motif: BannerMotif, w: number, h: number, accent: string, seed: string): string {
  const r = rng(seed);
  let s = "";
  switch (motif) {
    case "snow":
      for (let i = 0; i < 46; i++) {
        const x = r() * w;
        const y = r() * h;
        const size = 4 + r() * 10;
        let flake = "";
        for (let k = 0; k < 3; k++) flake += line(-size, 0, size, 0, { stroke: "#ffffff", strokeWidth: 2, transform: `rotate(${k * 60})`, strokeLinecap: "round" });
        s += g(flake, { transform: `translate(${x.toFixed(0)} ${y.toFixed(0)})`, opacity: (0.35 + r() * 0.5).toFixed(2) });
      }
      break;
    case "sparkle":
      for (let i = 0; i < 26; i++) s += star(r() * w, r() * h, 5 + r() * 12, { fill: i % 3 ? "#ffffff" : accent, opacity: (0.4 + r() * 0.5).toFixed(2) });
      break;
    case "rain":
      for (let i = 0; i < 70; i++) {
        const x = r() * w;
        const y = r() * h;
        s += line(x, y, x - 10, y + 28, { stroke: "#ffffff", strokeWidth: 2.5, strokeLinecap: "round", opacity: (0.25 + r() * 0.4).toFixed(2) });
      }
      break;
    case "sun":
      s += circle(w * 0.78, h * 0.12, h * 0.55, { fill: c.rad([[accent, 0, 0.55], [accent, 1, 0]]) });
      for (let i = 0; i < 24; i++) s += circle(r() * w, r() * h, 3 + r() * 6, { fill: "#ffffff", opacity: 0.35 });
      break;
    case "diya":
      for (let i = 0; i < 14; i++) {
        const x = r() * w;
        const y = r() * h;
        s += circle(x, y, 26, { fill: accent, opacity: 0.3, filter: c.blur(8) });
        s += path(`M ${x - 14} ${y + 6} Q ${x} ${y + 22} ${x + 14} ${y + 6} Z`, { fill: "#f59e0b", opacity: 0.85 });
        s += path(`M ${x} ${y + 4} C ${x - 6} ${y - 4} ${x - 2} ${y - 14} ${x} ${y - 20} C ${x + 2} ${y - 14} ${x + 6} ${y - 4} ${x} ${y + 4} Z`, { fill: "#fde68a" });
      }
      break;
    case "leaf":
      for (let i = 0; i < 18; i++) {
        const x = r() * w;
        const y = r() * h;
        s += path(`M ${x} ${y} c 10 -24 34 -30 46 -26 c -2 20 -22 34 -46 26 z`, { fill: "#ffffff", opacity: (0.12 + r() * 0.18).toFixed(2), transform: `rotate(${(r() * 360).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})` });
      }
      break;
    case "waves":
      for (let i = 0; i < 6; i++) {
        const y = h * (0.15 + i * 0.16);
        s += path(`M 0 ${y} C ${w * 0.25} ${y - 40} ${w * 0.5} ${y + 40} ${w * 0.75} ${y} S ${w} ${y - 30} ${w} ${y}`, { fill: "none", stroke: "#ffffff", strokeWidth: 2, opacity: 0.14 });
      }
      break;
    case "dots":
      for (let x = 30; x < w; x += 44) for (let y = 30; y < h; y += 44) s += circle(x, y, 2.4, { fill: "#ffffff", opacity: 0.16 });
      break;
    default:
      for (let i = 0; i < 5; i++) s += circle(w * 0.72, h * 0.5, 120 + i * 90, { fill: "none", stroke: "#ffffff", strokeWidth: 2, opacity: 0.12 });
  }
  return s;
}

export function renderBannerSvg(b: BannerArt): string {
  const w = b.width ?? 1600;
  const h = b.height ?? 640;
  const c = new Ctx(uid("banner" + b.slug));
  let s = rect(0, 0, w, h, { fill: c.lin([[b.from, 0], [b.to, 1]], 0, 0, 1, 1) });
  s += motifLayer(c, b.motif, w, h, b.accent, b.slug);
  s += circle(w * 0.74, h * 0.56, h * 0.52, { fill: "#ffffff", opacity: 0.1 });
  s += circle(w * 0.74, h * 0.56, h * 0.38, { fill: "#ffffff", opacity: 0.1 });
  if (b.textSide !== "none") {
    s += rect(0, 0, w * 0.5, h, { fill: c.lin([[darken(b.from, 0.25), 0, 0.35], [b.from, 1, 0]], 0, 0, 1, 0) });
  }
  for (const it of b.items) {
    s += g(drawProduct(c, it.product), { transform: `translate(${it.x} ${it.y}) scale(${it.scale})` });
  }
  return svgDoc(w, h, c, s, b.label);
}

const PLACEHOLDER_ICONS: Record<string, string> = {
  electronics:
    rect(250, 250, 300, 200, { rx: 18, fill: "none", stroke: "#475569", strokeWidth: 14 }) + path("M 340 520 L 460 520 M 400 450 L 400 520", { stroke: "#475569", strokeWidth: 14, strokeLinecap: "round" }),
  clothing:
    path("M 400 260 a 28 28 0 1 1 28 28 q -28 6 -28 34 L 220 470 Q 200 486 222 492 L 578 492 Q 600 486 578 470 L 400 322", { fill: "none", stroke: "#475569", strokeWidth: 14, strokeLinecap: "round", strokeLinejoin: "round" }),
  groceries:
    path("M 230 340 L 570 340 L 540 520 L 260 520 Z M 300 340 L 360 250 M 500 340 L 440 250", { fill: "none", stroke: "#475569", strokeWidth: 14, strokeLinecap: "round", strokeLinejoin: "round" }),
  household:
    path("M 230 380 L 400 250 L 570 380 M 270 350 L 270 530 L 530 530 L 530 350 M 370 530 L 370 440 L 430 440 L 430 530", { fill: "none", stroke: "#475569", strokeWidth: 14, strokeLinecap: "round", strokeLinejoin: "round" }),
};

/** Neutral fallback image shown when a product image is missing or fails to load. */
export function renderPlaceholderSvg(categorySlug: string, bg: string, label: string): string {
  const c = new Ctx(uid("ph" + categorySlug));
  let s = studio(c, bg);
  s += circle(400, 390, 210, { fill: "#ffffff", opacity: 0.6 });
  s += g(PLACEHOLDER_ICONS[categorySlug] ?? PLACEHOLDER_ICONS.household, { opacity: 0.7 });
  s += text(400, 680, "Image coming soon", { size: 30, weight: 700, fill: "#334155" });
  return svgDoc(800, 800, c, s, label);
}
