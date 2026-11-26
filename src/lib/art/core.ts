/**
 * Tiny SVG toolkit used to render the store's original product artwork.
 * Every drawer works in an 800 × 800 coordinate space.
 */

export type ArtKind =
  // electronics
  | "phone" | "laptop" | "headphones" | "earbuds" | "speaker" | "watch" | "keyboard" | "combo"
  | "mouse" | "hub" | "powerbank" | "camera" | "tv" | "router"
  // clothing
  | "tshirt" | "shirt" | "top" | "dress" | "hoodie" | "puffer" | "denimjacket" | "jeans" | "joggers"
  | "leggings" | "sneaker" | "wallet" | "sunglasses"
  // groceries
  | "sack" | "pouch" | "flourbag" | "bottle" | "jar" | "box" | "biscuit" | "chips"
  // household
  | "spray" | "jug" | "kadai" | "cooker" | "containers" | "glassjars" | "dispenser" | "towels" | "cushion"
  | "clock" | "toothpaste" | "tissuebox" | "toiletrolls" | "bulb" | "stringlights" | "extension" | "dustbin";

export type ArtSpec = {
  kind: ArtKind;
  /** Main product colour. */
  color: string;
  /** Secondary / accent colour. */
  accent?: string;
  /** Kind-specific variation (e.g. "gaming", "round", "wrap"). */
  style?: string;
  /** Background tint override. */
  bg?: string;
  /** Packaging copy. */
  title?: string;
  subtitle?: string;
  badge?: string;
  /** Packaging illustration / pattern hint. */
  motif?: string;
};

export type DrawParams = ArtSpec & { brand: string; accent: string };
export type Drawer = (c: Ctx, p: DrawParams) => string;

export const FONT = "'Plus Jakarta Sans','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

// ---------------------------------------------------------------- colours

function parseHex(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((ch) => ch + ch).join("");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function mix(a: string, b: string, t: number): string {
  const A = parseHex(a);
  const B = parseHex(b);
  return (
    "#" +
    A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("")
  );
}

export const lighten = (color: string, t: number) => mix(color, "#ffffff", t);
export const darken = (color: string, t: number) => mix(color, "#000000", t);

export function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export const isLight = (hex: string) => luminance(hex) > 0.45;
/** Readable text colour on top of `bg`. */
export const ink = (bg: string, dark = "#0f172a", light = "#ffffff") => (isLight(bg) ? dark : light);

// ---------------------------------------------------------------- markup

type AttrValue = string | number | undefined | null | false;
export type Attrs = Record<string, AttrValue>;

export function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const kebab = (key: string) => key.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());

export function attrs(o: Attrs): string {
  return Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => `${kebab(k)}="${typeof v === "number" ? +v.toFixed(2) : esc(String(v))}"`)
    .join(" ");
}

export const rect = (x: number, y: number, w: number, h: number, o: Attrs = {}) =>
  `<rect ${attrs({ x, y, width: w, height: h, ...o })}/>`;
export const circle = (cx: number, cy: number, r: number, o: Attrs = {}) => `<circle ${attrs({ cx, cy, r, ...o })}/>`;
export const ellipse = (cx: number, cy: number, rx: number, ry: number, o: Attrs = {}) =>
  `<ellipse ${attrs({ cx, cy, rx, ry, ...o })}/>`;
export const path = (d: string, o: Attrs = {}) => `<path ${attrs({ d, ...o })}/>`;
export const line = (x1: number, y1: number, x2: number, y2: number, o: Attrs = {}) =>
  `<line ${attrs({ x1, y1, x2, y2, ...o })}/>`;
export const g = (content: string, o: Attrs = {}) => `<g ${attrs(o)}>${content}</g>`;
export const poly = (points: Array<[number, number]>, o: Attrs = {}) =>
  `<polygon ${attrs({ points: points.map(([x, y]) => `${x},${y}`).join(" "), ...o })}/>`;

export type TextOpts = {
  size?: number;
  weight?: number;
  fill?: string;
  anchor?: "start" | "middle" | "end";
  ls?: number;
  opacity?: number;
  italic?: boolean;
  transform?: string;
};

export function text(x: number, y: number, value: string, o: TextOpts = {}): string {
  return `<text ${attrs({
    x,
    y,
    fontFamily: FONT,
    fontSize: o.size ?? 24,
    fontWeight: o.weight ?? 600,
    fill: o.fill ?? "#0f172a",
    textAnchor: o.anchor ?? "middle",
    letterSpacing: o.ls,
    opacity: o.opacity,
    fontStyle: o.italic ? "italic" : undefined,
    transform: o.transform,
  })}>${esc(value)}</text>`;
}

/** Greedy word wrap by approximate character count. */
export function wrapText(value: string, maxChars: number, maxLines = 3): string[] {
  const words = value.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S*$/, "") + "…";
    return kept;
  }
  return lines;
}

/** Multi-line centred/left text block. Returns markup and the y after the block. */
export function textBlock(
  x: number,
  y: number,
  value: string,
  maxChars: number,
  o: TextOpts & { lineHeight?: number; maxLines?: number } = {},
): { svg: string; endY: number } {
  const lines = wrapText(value, maxChars, o.maxLines ?? 3);
  const lh = o.lineHeight ?? (o.size ?? 24) * 1.18;
  const svg = lines.map((ln, i) => text(x, y + i * lh, ln, o)).join("");
  return { svg, endY: y + (lines.length - 1) * lh };
}

// ---------------------------------------------------------------- defs context

type Stop = [color: string, offset: number, opacity?: number];

export class Ctx {
  private defs: string[] = [];
  private n = 0;

  constructor(readonly uid: string) {}

  id(prefix = "d"): string {
    return `${this.uid}${prefix}${this.n++}`;
  }

  add(def: string): void {
    this.defs.push(def);
  }

  private stops(stops: Stop[]): string {
    return stops
      .map(([color, offset, opacity]) =>
        `<stop offset="${offset}" stop-color="${color}"${opacity != null ? ` stop-opacity="${opacity}"` : ""}/>`,
      )
      .join("");
  }

  lin(stops: Stop[], x1 = 0, y1 = 0, x2 = 0, y2 = 1): string {
    const id = this.id("l");
    this.defs.push(
      `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${this.stops(stops)}</linearGradient>`,
    );
    return `url(#${id})`;
  }

  rad(stops: Stop[], cx = 0.5, cy = 0.5, r = 0.5, fx?: number, fy?: number): string {
    const id = this.id("r");
    const focus = fx != null ? ` fx="${fx}" fy="${fy ?? cy}"` : "";
    this.defs.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${focus}>${this.stops(stops)}</radialGradient>`);
    return `url(#${id})`;
  }

  blur(std: number): string {
    const id = this.id("f");
    this.defs.push(
      `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${std}"/></filter>`,
    );
    return `url(#${id})`;
  }

  pattern(w: number, h: number, content: string, transform?: string): string {
    const id = this.id("p");
    this.defs.push(
      `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"${transform ? ` patternTransform="${transform}"` : ""}>${content}</pattern>`,
    );
    return `url(#${id})`;
  }

  clip(content: string): string {
    const id = this.id("c");
    this.defs.push(`<clipPath id="${id}">${content}</clipPath>`);
    return `url(#${id})`;
  }

  defsSvg(): string {
    return this.defs.join("");
  }
}

// ---------------------------------------------------------------- shared pieces

export function shadow(c: Ctx, cx: number, cy: number, rx: number, ry: number, opacity = 0.22): string {
  return ellipse(cx, cy, rx, ry, { fill: "#0f172a", opacity, filter: c.blur(Math.max(6, ry * 0.7)) });
}

/** A brushed-metal style horizontal gradient. */
export function metal(c: Ctx, base = "#cbd5e1", vertical = false): string {
  const stops: Stop[] = [
    [lighten(base, 0.35), 0],
    [base, 0.3],
    [lighten(base, 0.55), 0.52],
    [darken(base, 0.12), 0.78],
    [lighten(base, 0.2), 1],
  ];
  return vertical ? c.lin(stops, 0, 0, 0, 1) : c.lin(stops, 0, 0, 1, 0);
}

/** Soft vertical body gradient for a coloured object. */
export function body(c: Ctx, color: string, diagonal = true): string {
  return diagonal
    ? c.lin([[lighten(color, 0.18), 0], [color, 0.45], [darken(color, 0.2), 1]], 0, 0, 1, 1)
    : c.lin([[lighten(color, 0.15), 0], [color, 0.5], [darken(color, 0.18), 1]]);
}

/** Pill-shaped weight/size badge. */
export function badge(x: number, y: number, label: string, bg: string, fg = ink(bg), size = 24): string {
  const w = Math.max(84, label.length * size * 0.62 + 40);
  return rect(x - w / 2, y - size * 0.95, w, size * 1.75, { rx: size * 0.875, fill: bg }) +
    text(x, y + size * 0.15, label, { size, weight: 800, fill: fg });
}

export function star(cx: number, cy: number, r: number, o: Attrs = {}): string {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
  }
  return poly(pts, o);
}

/** Deterministic pseudo-random generator (mulberry32) so artwork is reproducible. */
export function rng(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
