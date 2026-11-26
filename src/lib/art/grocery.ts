import {
  Ctx, DrawParams, badge, body, circle, darken, ellipse, g, ink, lighten, line, path, poly, rect, rng, shadow, text, textBlock,
} from "./core";

/** Font size that keeps `value` inside `maxWidth` (approximate glyph width 0.6em). */
export const fit = (value: string, maxWidth: number, base: number) =>
  Math.max(12, Math.min(base, maxWidth / Math.max(1, value.length * 0.6)));

function zigzagBand(x: number, y: number, w: number, h: number, teeth: number, up: boolean, fill: string): string {
  const step = w / teeth;
  let d = up ? `M ${x} ${y + h} L ${x} ${y + 8}` : `M ${x} ${y} L ${x} ${y + h - 8}`;
  for (let i = 0; i < teeth; i++) {
    const x1 = x + i * step + step / 2;
    const x2 = x + (i + 1) * step;
    d += up ? ` L ${x1} ${y} L ${x2} ${y + 8}` : ` L ${x1} ${y + h} L ${x2} ${y + h - 8}`;
  }
  d += up ? ` L ${x + w} ${y + h} Z` : ` L ${x + w} ${y} Z`;
  return path(d, { fill });
}

function grains(c: Ctx, motif: string | undefined): { base: string; fill: string } {
  switch (motif) {
    case "chana":
      return { base: "#e2bf85", fill: c.pattern(22, 22, circle(6, 6, 7, { fill: "#f0d6a2", stroke: "#c08f52", strokeWidth: 1.2 }) + circle(17, 16, 7, { fill: "#ecd09a", stroke: "#c08f52", strokeWidth: 1.2 })) };
    case "sugar":
      return { base: "#eef2f7", fill: c.pattern(10, 10, rect(2, 2, 5, 5, { fill: "#ffffff", stroke: "#cbd5e1", strokeWidth: 0.8, transform: "rotate(20 4.5 4.5)" })) };
    case "salt":
      return { base: "#eef2f7", fill: c.pattern(6, 6, circle(3, 3, 1.6, { fill: "#ffffff", stroke: "#cbd5e1", strokeWidth: 0.6 })) };
    case "jaggery":
      return { base: "#a96a30", fill: c.pattern(9, 9, circle(3, 3, 2.6, { fill: "#c98a47" }) + circle(7, 7, 2, { fill: "#8a4f1c" })) };
    default:
      return { base: "#f2b632", fill: c.pattern(14, 14, circle(4, 4, 4.6, { fill: "#f9d36a", stroke: "#d99a1f", strokeWidth: 1 }) + circle(11, 10, 4.6, { fill: "#f6c94e", stroke: "#d99a1f", strokeWidth: 1 })) };
  }
}

export function sack(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const acc = p.accent;
  const bag = "M 240 178 L 560 178 C 586 300 592 520 572 656 L 228 656 C 208 520 214 300 240 178 Z";
  let s = shadow(c, 400, 676, 205, 16);
  s += path(bag, { fill: body(c, col, false) });
  s += path(bag, {
    fill: c.pattern(8, 8, line(0, 4, 8, 4, { stroke: darken(col, 0.3), strokeWidth: 1, opacity: 0.35 }) + line(4, 0, 4, 8, { stroke: lighten(col, 0.25), strokeWidth: 1, opacity: 0.25 })),
  });
  s += zigzagBand(236, 158, 328, 34, 20, true, darken(col, 0.2));
  s += zigzagBand(226, 640, 348, 34, 21, false, darken(col, 0.25));
  s += rect(352, 202, 96, 28, { rx: 14, fill: darken(col, 0.5), stroke: lighten(col, 0.25), strokeWidth: 2 });
  s += rect(268, 252, 264, 326, { rx: 22, fill: "#fffaf0", stroke: acc, strokeWidth: 4 });
  s += text(400, 296, p.brand, { size: fit(p.brand, 230, 28), weight: 800, fill: col, ls: 0.5 });
  s += line(318, 312, 482, 312, { stroke: acc, strokeWidth: 2 });
  s += poly([[400, 305], [407, 312], [400, 319], [393, 312]], { fill: acc });
  const title = textBlock(400, 352, p.title ?? "", 13, { size: 32, weight: 800, fill: darken(col, 0.15), maxLines: 2 });
  s += title.svg;
  s += text(400, title.endY + 28, p.subtitle ?? "", { size: 16, weight: 600, fill: "#57534e" });
  // bowl of rice
  s += path("M 330 494 Q 400 566 470 494 Z", { fill: acc });
  s += path("M 334 496 Q 400 426 466 496 Z", { fill: "#fbf3df", stroke: "#d9c99f", strokeWidth: 2 });
  const r = rng(p.title ?? "rice");
  for (let i = 0; i < 60; i++) {
    const x = 344 + r() * 112;
    const y = 462 + r() * 32 + Math.abs(x - 400) * 0.3;
    if (y > 492) continue;
    s += ellipse(x, y, 7, 2.8, { fill: "#ffffff", stroke: "#b9a77c", strokeWidth: 1, transform: `rotate(${Math.round(r() * 180)} ${x.toFixed(1)} ${y.toFixed(1)})` });
  }
  s += ellipse(400, 495, 72, 7, { fill: darken(acc, 0.25) });
  if (p.badge) s += badge(400, 616, p.badge, acc);
  return s;
}

export function pouch(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const fg = ink(col);
  const POUCH = "M 262 176 L 538 176 L 540 206 C 552 330 562 520 554 640 Q 550 668 522 668 L 278 668 Q 250 668 246 640 C 238 520 248 330 260 206 Z";
  let s = shadow(c, 400, 680, 190, 15);
  s += path(POUCH, { fill: body(c, col, false) });
  s += rect(262, 176, 276, 34, { fill: darken(col, 0.18) });
  s += rect(262, 176, 276, 34, { fill: c.pattern(6, 34, line(3, 0, 3, 34, { stroke: darken(col, 0.35), strokeWidth: 1.4 })) });
  s += line(266, 228, 534, 228, { stroke: darken(col, 0.3), strokeWidth: 3, strokeDasharray: "5 4" });
  s += poly([[262, 212], [274, 219], [262, 226]], { fill: "#ffffff", opacity: 0.7 });
  s += path("M 286 240 C 280 340 278 480 286 620", { fill: "none", stroke: "#ffffff", strokeWidth: 18, strokeLinecap: "round", opacity: 0.13 });
  s += text(400, 274, p.brand, { size: fit(p.brand, 240, 26), weight: 800, fill: fg, ls: 0.5 });
  const title = textBlock(400, 318, p.title ?? "", 14, { size: 34, weight: 800, fill: fg, maxLines: 2 });
  s += title.svg;
  s += text(400, title.endY + 26, p.subtitle ?? "", { size: 16, weight: 600, fill: fg, opacity: 0.85 });
  const contents = grains(c, p.motif);
  const wy = Math.max(470, title.endY + 130);
  s += ellipse(400, wy, 108, 78, { fill: contents.base });
  s += ellipse(400, wy, 108, 78, { fill: contents.fill });
  s += ellipse(370, wy - 36, 40, 14, { fill: "#ffffff", opacity: 0.35 });
  s += ellipse(400, wy, 108, 78, { fill: "none", stroke: "#ffffff", strokeWidth: 5 });
  if (p.badge) s += badge(400, 622, p.badge, "#ffffff", col);
  return s;
}

function wheatEar(x: number, y: number, angle: number, color: string): string {
  let s = line(0, 0, 0, -150, { stroke: color, strokeWidth: 3.5, strokeLinecap: "round" });
  for (let i = 0; i < 6; i++) {
    const yy = -60 - i * 16;
    s += ellipse(-9, yy, 7, 13, { fill: color, transform: `rotate(-28 -9 ${yy})` });
    s += ellipse(9, yy, 7, 13, { fill: color, transform: `rotate(28 9 ${yy})` });
  }
  s += ellipse(0, -160, 6, 13, { fill: color });
  return g(s, { transform: `translate(${x} ${y}) rotate(${angle})` });
}

export function flourbag(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const acc = p.accent;
  let s = shadow(c, 400, 676, 200, 15);
  s += path("M 252 196 L 548 196 L 562 640 Q 562 662 540 662 L 260 662 Q 238 662 238 640 Z", { fill: body(c, col, false) });
  s += rect(248, 162, 304, 46, { rx: 8, fill: darken(col, 0.18) });
  s += line(256, 186, 544, 186, { stroke: "#ffffff", strokeWidth: 2, strokeDasharray: "6 5", opacity: 0.7 });
  s += text(400, 246, p.brand, { size: fit(p.brand, 260, 27), weight: 800, fill: ink(col), ls: 0.5 });
  s += ellipse(400, 440, 130, 162, { fill: "#fffaf0", stroke: acc, strokeWidth: 5 });
  s += wheatEar(386, 420, -16, "#d39b2a") + wheatEar(414, 420, 16, "#c8871d");
  const title = textBlock(400, 470, p.title ?? "", 12, { size: 31, weight: 800, fill: darken(col, 0.2), maxLines: 2 });
  s += title.svg;
  s += text(400, title.endY + 26, p.subtitle ?? "", { size: 15, weight: 600, fill: "#78716c" });
  if (p.badge) s += badge(400, 630, p.badge, acc);
  return s;
}

function motifArt(c: Ctx, motif: string | undefined, x: number, y: number, color: string): string {
  switch (motif) {
    case "sunflower": {
      let s = "";
      for (let i = 0; i < 12; i++) {
        const a = (i * 30 * Math.PI) / 180;
        s += ellipse(x + Math.cos(a) * 22, y + Math.sin(a) * 22, 13, 6, { fill: "#facc15", transform: `rotate(${i * 30} ${(x + Math.cos(a) * 22).toFixed(1)} ${(y + Math.sin(a) * 22).toFixed(1)})` });
      }
      return s + circle(x, y, 15, { fill: "#78350f" }) + circle(x, y, 15, { fill: c.pattern(5, 5, circle(2.5, 2.5, 1, { fill: "#a16207" })) });
    }
    case "peanut":
      return g(
        ellipse(-12, 0, 18, 22, { fill: "#d6a25c" }) + ellipse(14, 2, 16, 20, { fill: "#d6a25c" }) + rect(-12, -10, 24, 22, { fill: "#d6a25c" }) +
          path("M -24 -4 q 6 -6 12 0 M -4 8 q 6 -6 12 0 M 12 -8 q 6 -6 12 0", { fill: "none", stroke: "#a87632", strokeWidth: 2 }),
        { transform: `translate(${x} ${y}) rotate(-20)` },
      );
    case "lavender": {
      let s = path(`M ${x} ${y + 40} C ${x - 4} ${y + 10} ${x + 4} ${y - 10} ${x} ${y - 40}`, { fill: "none", stroke: "#4d7c0f", strokeWidth: 3 });
      for (let i = 0; i < 6; i++) {
        s += ellipse(x - 6, y - 34 + i * 10, 5, 7, { fill: color }) + ellipse(x + 6, y - 30 + i * 10, 5, 7, { fill: lighten(color, 0.2) });
      }
      return s;
    }
    case "leaf":
      return (
        path(`M ${x - 30} ${y + 24} C ${x - 30} ${y - 20} ${x + 10} ${y - 40} ${x + 34} ${y - 34} C ${x + 36} ${y + 4} ${x + 6} ${y + 34} ${x - 30} ${y + 24} Z`, { fill: color }) +
        path(`M ${x - 26} ${y + 20} C ${x - 4} ${y + 2} ${x + 14} ${y - 14} ${x + 30} ${y - 30}`, { fill: "none", stroke: "#ffffff", strokeWidth: 2.5, opacity: 0.8 })
      );
    default:
      return circle(x, y, 26, { fill: color, opacity: 0.85 }) + circle(x - 8, y - 8, 7, { fill: "#ffffff", opacity: 0.5 });
  }
}

export function bottle(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const acc = p.accent;
  const liquid = c.lin([[lighten(col, 0.3), 0], [col, 0.5], [darken(col, 0.18), 1]], 0, 0, 1, 0.3);
  if (p.style === "shampoo") {
    let s = shadow(c, 400, 668, 120, 12);
    s += rect(350, 138, 100, 62, { rx: 18, fill: c.lin([[lighten(acc, 0.3), 0], [acc, 1]]) });
    s += line(352, 166, 448, 166, { stroke: darken(acc, 0.2), strokeWidth: 2 });
    s += path("M 350 198 L 450 198 C 470 222 478 252 478 292 L 478 620 Q 478 656 442 656 L 358 656 Q 322 656 322 620 L 322 292 C 322 252 330 222 350 198 Z", { fill: body(c, col) });
    s += path("M 342 250 C 336 360 336 520 342 620", { fill: "none", stroke: "#ffffff", strokeWidth: 12, strokeLinecap: "round", opacity: 0.25 });
    s += rect(334, 320, 132, 268, { rx: 14, fill: "#ffffff", opacity: 0.94 });
    s += text(400, 352, p.brand, { size: fit(p.brand, 120, 20), weight: 800, fill: darken(col, 0.3) });
    s += motifArt(c, p.motif, 400, 410, col);
    const t = textBlock(400, 474, p.title ?? "", 11, { size: 20, weight: 800, fill: darken(col, 0.35), maxLines: 2 });
    s += t.svg;
    s += text(400, t.endY + 24, p.subtitle ?? "", { size: 13, weight: 600, fill: "#57534e" });
    if (p.badge) s += text(400, 576, p.badge, { size: 15, weight: 800, fill: darken(col, 0.2) });
    return s;
  }
  if (p.style === "floor") {
    let s = shadow(c, 400, 672, 140, 13);
    s += rect(324, 146, 76, 54, { rx: 10, fill: c.lin([[lighten(acc, 0.1), 0], [darken(acc, 0.2), 1]]) });
    s += path("M 336 198 L 392 198 L 398 228 L 330 228 Z", { fill: darken(col, 0.1) });
    s += path("M 330 228 C 296 240 286 264 286 302 L 286 620 Q 286 656 322 656 L 478 656 Q 514 656 514 620 L 514 330 C 514 270 474 238 398 228 Z", { fill: liquid, opacity: 0.96 });
    s += path("M 306 290 C 300 380 300 520 306 620", { fill: "none", stroke: "#ffffff", strokeWidth: 12, strokeLinecap: "round", opacity: 0.25 });
    s += rect(304, 356, 192, 236, { rx: 16, fill: "#ffffff", opacity: 0.95 });
    s += rect(304, 356, 192, 44, { rx: 16, fill: col });
    s += rect(304, 382, 192, 18, { fill: col });
    s += text(400, 386, p.brand, { size: fit(p.brand, 170, 21), weight: 800, fill: "#ffffff" });
    s += motifArt(c, p.motif, 400, 452, col);
    const t = textBlock(400, 522, p.title ?? "", 13, { size: 23, weight: 800, fill: darken(col, 0.3), maxLines: 2 });
    s += t.svg;
    s += text(400, t.endY + 24, p.subtitle ?? "", { size: 14, weight: 600, fill: "#6b21a8" });
    if (p.badge) s += badge(400, 626, p.badge, acc, darken(col, 0.4), 20);
    return s;
  }
  // cooking oil
  let s = shadow(c, 400, 668, 130, 13);
  s += rect(368, 138, 64, 46, { rx: 8, fill: c.lin([[lighten(acc, 0.15), 0], [darken(acc, 0.15), 1]]) });
  for (let x = 376; x < 428; x += 8) s += line(x, 142, x, 180, { stroke: darken(acc, 0.3), strokeWidth: 1.5, opacity: 0.6 });
  s += path("M 378 184 L 422 184 L 426 210 L 374 210 Z", { fill: lighten(col, 0.25), opacity: 0.95 });
  s += path("M 374 210 C 330 232 302 262 302 312 L 302 612 Q 302 652 342 652 L 458 652 Q 498 652 498 612 L 498 312 C 498 262 470 232 426 210 Z", { fill: liquid, opacity: 0.95 });
  s += path("M 304 300 Q 400 314 496 300 M 304 326 Q 400 340 496 326", { fill: "none", stroke: "#ffffff", strokeWidth: 2.5, opacity: 0.45 });
  s += path("M 328 290 C 320 380 320 520 328 612", { fill: "none", stroke: "#ffffff", strokeWidth: 14, strokeLinecap: "round", opacity: 0.3 });
  s += rect(302, 376, 196, 204, { fill: "#ffffff", opacity: 0.96 });
  s += rect(302, 376, 196, 42, { fill: acc });
  s += text(400, 405, p.brand, { size: fit(p.brand, 180, 22), weight: 800, fill: "#ffffff" });
  s += motifArt(c, p.motif, 400, 462, acc);
  s += text(400, 526, p.title ?? "", { size: fit(p.title ?? "", 180, 25), weight: 800, fill: darken(acc, 0.35) });
  s += text(400, 552, p.subtitle ?? "", { size: 14, weight: 600, fill: "#57534e" });
  if (p.badge) s += badge(400, 612, p.badge, acc, "#ffffff", 20);
  return s;
}

export function jar(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const acc = p.accent;
  const coffee = p.style === "coffee";
  let s = shadow(c, 400, 652, 140, 13);
  s += rect(296, 194, 208, 68, { rx: 12, fill: c.lin([[lighten(acc, 0.15), 0], [darken(acc, 0.2), 1]]) });
  for (let x = 306; x < 500; x += 10) s += line(x, 200, x, 256, { stroke: darken(acc, 0.35), strokeWidth: 1.5, opacity: 0.45 });
  s += rect(306, 258, 188, 14, { fill: darken(acc, 0.3) });
  s += rect(286, 268, 228, 372, { rx: 36, fill: "#ffffff", opacity: 0.45, stroke: "#e2e8f0", strokeWidth: 3 });
  const contents = coffee
    ? c.pattern(8, 8, rect(0, 0, 8, 8, { fill: "#3b2416" }) + circle(2, 2, 1.6, { fill: "#5a3a24" }) + circle(6, 6, 1.3, { fill: "#24150c" }))
    : c.pattern(16, 16, rect(0, 0, 16, 16, { fill: lighten(col, 0.25) }) + poly([[2, 4], [7, 1], [10, 6], [5, 10]], { fill: col }) + poly([[9, 10], [14, 9], [13, 15], [8, 14]], { fill: lighten(col, 0.4) }));
  s += rect(298, 296, 204, 332, { rx: 28, fill: contents });
  s += rect(286, 404, 228, 168, { fill: coffee ? acc : "#fffaf0" });
  const fg = coffee ? ink(acc) : darken(col, 0.45);
  s += text(400, 438, p.brand, { size: fit(p.brand, 200, 22), weight: 800, fill: fg });
  const t = textBlock(400, 482, p.title ?? "", 13, { size: 28, weight: 800, fill: fg, maxLines: 2 });
  s += t.svg;
  s += text(400, t.endY + 26, p.subtitle ?? "", { size: 14, weight: 600, fill: fg, opacity: 0.85 });
  s += rect(302, 290, 16, 320, { rx: 8, fill: "#ffffff", opacity: 0.4 });
  if (p.badge) s += badge(400, 604, p.badge, coffee ? "#fef3c7" : acc, coffee ? darken(col, 0.2) : "#ffffff", 18);
  return s;
}

export function box(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const acc = p.accent;
  const fg = ink(col);
  let s = shadow(c, 410, 640, 190, 14);
  s += poly([[250, 230], [310, 196], [560, 196], [500, 230]], { fill: lighten(col, 0.2) });
  s += poly([[500, 230], [560, 196], [560, 596], [500, 630]], { fill: darken(col, 0.25) });
  s += rect(250, 230, 250, 400, { fill: body(c, col, false) });
  s += rect(250, 230, 250, 10, { fill: acc });
  s += text(375, 282, p.brand, { size: fit(p.brand, 220, 26), weight: 800, fill: fg });
  const t = textBlock(375, 328, p.title ?? "", 11, { size: 32, weight: 800, fill: fg, maxLines: 2 });
  s += t.svg;
  s += text(375, t.endY + 26, p.subtitle ?? "", { size: 15, weight: 600, fill: fg, opacity: 0.85 });
  const cy = 510;
  if (p.style === "tea") {
    s += path(`M 318 ${cy - 30} L 432 ${cy - 30} L 424 ${cy + 26} Q 420 ${cy + 44} 400 ${cy + 44} L 350 ${cy + 44} Q 330 ${cy + 44} 326 ${cy + 26} Z`, { fill: "#ffffff" });
    s += path(`M 432 ${cy - 18} C 462 ${cy - 18} 462 ${cy + 18} 428 ${cy + 16}`, { fill: "none", stroke: "#ffffff", strokeWidth: 8 });
    s += ellipse(375, cy - 30, 57, 9, { fill: "#b45309" });
    s += ellipse(375, cy + 52, 84, 10, { fill: "#ffffff", opacity: 0.9 });
    s += path(`M 352 ${cy - 48} q -10 -20 4 -40 M 380 ${cy - 48} q -10 -20 4 -40`, { fill: "none", stroke: "#ffffff", strokeWidth: 4, strokeLinecap: "round", opacity: 0.7 });
    s += ellipse(458, cy - 52, 18, 9, { fill: "#4ade80", transform: `rotate(-30 458 ${cy - 52})` });
    s += ellipse(474, cy - 30, 16, 8, { fill: "#22c55e", transform: `rotate(20 474 ${cy - 30})` });
  } else if (p.style === "detergent") {
    const r = rng(p.title ?? "bubbles");
    for (let i = 0; i < 9; i++) {
      const x = 290 + r() * 170;
      const y = cy - 50 + r() * 100;
      const rad = 12 + r() * 26;
      s += circle(x, y, rad, { fill: c.rad([["#ffffff", 0, 0.95], ["#e0f2fe", 0.7, 0.5], [acc, 1, 0.6]], 0.35, 0.35, 0.65), stroke: "#ffffff", strokeWidth: 2 });
    }
    s += text(375, cy + 70, "Power Enzymes", { size: 15, weight: 700, fill: acc });
  } else {
    const powder = p.motif === "masala" ? "#7c3a1d" : "#eab308";
    s += path(`M 308 ${cy} Q 375 ${cy + 76} 442 ${cy} Z`, { fill: acc });
    s += path(`M 314 ${cy + 2} Q 375 ${cy - 74} 436 ${cy + 2} Z`, { fill: powder });
    s += path(`M 314 ${cy + 2} Q 375 ${cy - 74} 436 ${cy + 2} Z`, { fill: c.pattern(6, 6, circle(3, 3, 1.2, { fill: darken(powder, 0.25) })) });
    s += ellipse(375, cy + 2, 66, 7, { fill: darken(acc, 0.3) });
    s += ellipse(470, cy + 40, 12, 26, { fill: "#16a34a", transform: `rotate(35 470 ${cy + 40})` });
  }
  if (p.badge) s += badge(375, 604, p.badge, acc, ink(acc), 20);
  s += text(530, 420, p.brand.toUpperCase(), { size: 16, weight: 800, fill: lighten(col, 0.35), ls: 3, transform: "rotate(-90 530 420)" });
  return s;
}

function cookie(c: Ctx, x: number, y: number, r: number, scalloped: boolean): string {
  const fill = c.rad([["#f7d08a", 0], ["#e3a650", 0.75], ["#c98632", 1]], 0.45, 0.4, 0.65);
  let s = "";
  if (scalloped) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      s += circle(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, r * 0.22, { fill: "#dda04a" });
    }
  }
  s += circle(x, y, r * 0.92, { fill, stroke: "#c4852f", strokeWidth: 1.5 });
  const holes: Array<[number, number]> = [[-0.4, -0.3], [0.1, -0.45], [0.45, -0.1], [-0.2, 0.2], [0.25, 0.35], [-0.5, 0.35], [0.05, 0]];
  for (const [dx, dy] of holes) s += circle(x + dx * r, y + dy * r, r * 0.05, { fill: "#a86a22" });
  return s;
}

export function biscuit(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const acc = p.accent;
  const fg = ink(col);
  let s = shadow(c, 400, 548, 260, 14);
  s += rect(146, 340, 36, 170, { rx: 6, fill: darken(col, 0.2) });
  s += rect(618, 340, 36, 170, { rx: 6, fill: darken(col, 0.2) });
  s += rect(146, 340, 36, 170, { fill: c.pattern(6, 170, line(3, 0, 3, 170, { stroke: darken(col, 0.4), strokeWidth: 1.6 })) });
  s += rect(618, 340, 36, 170, { fill: c.pattern(6, 170, line(3, 0, 3, 170, { stroke: darken(col, 0.4), strokeWidth: 1.6 })) });
  s += rect(170, 326, 460, 198, { rx: 20, fill: body(c, col, false) });
  s += rect(190, 340, 420, 20, { rx: 10, fill: "#ffffff", opacity: 0.2 });
  s += text(300, 400, p.brand, { size: fit(p.brand, 210, 28), weight: 800, fill: fg });
  const t = textBlock(300, 436, p.title ?? "", 14, { size: 23, weight: 800, fill: fg, maxLines: 2 });
  s += t.svg;
  if (p.badge) s += badge(300, t.endY + 50, p.badge, acc, ink(acc), 18);
  const scalloped = p.style !== "digestive";
  s += cookie(c, 548, 420, 62, scalloped) + cookie(c, 482, 446, 56, scalloped);
  return s;
}

export function chips(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const acc = p.accent;
  const pack = "M 262 196 L 538 196 C 556 260 566 380 562 470 C 560 560 552 610 538 650 L 262 650 C 248 610 240 560 238 470 C 234 380 244 260 262 196 Z";
  let s = shadow(c, 400, 676, 180, 14);
  s += path(pack, { fill: c.rad([[lighten(col, 0.25), 0], [col, 0.6], [darken(col, 0.3), 1]], 0.45, 0.4, 0.7) });
  s += zigzagBand(250, 176, 300, 36, 18, true, darken(col, 0.25));
  s += zigzagBand(250, 636, 300, 36, 18, false, darken(col, 0.3));
  s += path("M 280 240 C 270 340 268 480 278 610", { fill: "none", stroke: "#ffffff", strokeWidth: 16, strokeLinecap: "round", opacity: 0.16 });
  s += text(400, 262, p.brand, { size: fit(p.brand, 250, 26), weight: 800, fill: "#ffffff" });
  const t = textBlock(400, 310, p.title ?? "", 13, { size: 33, weight: 800, fill: "#ffffff", maxLines: 2 });
  s += t.svg;
  if (p.subtitle) {
    s += rect(310, t.endY + 18, 180, 38, { rx: 10, fill: acc });
    s += text(400, t.endY + 44, p.subtitle, { size: 18, weight: 800, fill: ink(acc) });
  }
  const cy = 500;
  if (p.style === "namkeen") {
    const r = rng(p.title ?? "bhujia");
    s += path(`M 300 ${cy + 40} Q 400 ${cy + 100} 500 ${cy + 40} Z`, { fill: darken(col, 0.35) });
    for (let i = 0; i < 70; i++) {
      const x = 310 + r() * 180;
      const y = cy + 40 - r() * 70 * (1 - Math.abs(x - 400) / 110);
      s += path(`M ${x.toFixed(1)} ${y.toFixed(1)} q 6 -5 12 0 t 12 0`, { fill: "none", stroke: i % 3 ? "#e0a03c" : "#c9822a", strokeWidth: 3, strokeLinecap: "round" });
    }
  } else {
    const chip = (x: number, y: number, rot: number) =>
      g(
        ellipse(0, 0, 54, 36, { fill: c.rad([["#fde68a", 0], ["#f5b83d", 0.8], ["#d9901f", 1]], 0.45, 0.4, 0.7) }) +
          path("M -40 -8 Q 0 -20 40 -8 M -44 8 Q 0 -4 44 8", { fill: "none", stroke: "#d9901f", strokeWidth: 2, opacity: 0.7 }) +
          circle(-16, -4, 3, { fill: "#b91c1c" }) + circle(12, 10, 2.5, { fill: "#b91c1c" }) + circle(24, -10, 2, { fill: "#7f1d1d" }),
        { transform: `translate(${x} ${y}) rotate(${rot})` },
      );
    s += chip(360, cy + 30, -18) + chip(442, cy + 22, 24) + chip(400, cy - 10, 4);
  }
  if (p.badge) s += badge(400, 616, p.badge, "#ffffff", col, 18);
  return s;
}

export const groceryDrawers = { sack, pouch, flourbag, bottle, jar, box, biscuit, chips };
