import {
  Ctx, DrawParams, badge, body, circle, darken, ellipse, g, ink, lighten, line, metal, path, poly, rect, rng, shadow, star, text, textBlock,
} from "./core";
import { fit } from "./grocery";

function liquidFill(c: Ctx, col: string): string {
  return c.lin([[lighten(col, 0.35), 0], [col, 0.5], [darken(col, 0.18), 1]], 0, 0, 1, 0.3);
}

export function spray(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const acc = p.accent;
  let s = shadow(c, 400, 670, 130, 13);
  s += path("M 372 236 C 330 254 310 292 310 340 L 310 622 Q 310 656 344 656 L 456 656 Q 490 656 490 622 L 490 340 C 490 292 470 254 428 236 Z", {
    fill: liquidFill(c, col),
    opacity: 0.92,
  });
  s += line(400, 244, 404, 640, { stroke: "#ffffff", strokeWidth: 3, opacity: 0.5 });
  s += path("M 330 300 C 324 400 324 520 330 620", { fill: "none", stroke: "#ffffff", strokeWidth: 12, strokeLinecap: "round", opacity: 0.3 });
  s += rect(370, 204, 60, 36, { rx: 6, fill: darken(acc, 0.15) });
  s += path("M 380 206 C 372 236 362 256 350 274 L 368 282 C 382 262 394 238 402 206 Z", { fill: darken(acc, 0.08) });
  s += path("M 352 150 L 452 150 Q 472 150 488 160 L 506 172 L 506 190 L 456 190 L 444 206 L 364 206 Q 352 206 352 194 Z", { fill: c.lin([[lighten(acc, 0.15), 0], [acc, 1]]) });
  s += rect(500, 168, 20, 18, { rx: 3, fill: darken(acc, 0.35) });
  s += rect(322, 384, 156, 198, { rx: 14, fill: "#ffffff", opacity: 0.95 });
  s += text(400, 416, p.brand, { size: fit(p.brand, 140, 19), weight: 800, fill: darken(acc, 0.2) });
  s += star(368, 452, 13, { fill: acc }) + star(432, 446, 9, { fill: lighten(acc, 0.3) }) + star(410, 470, 7, { fill: acc });
  const t = textBlock(400, 510, p.title ?? "", 12, { size: 21, weight: 800, fill: darken(acc, 0.35), maxLines: 2 });
  s += t.svg;
  s += text(400, t.endY + 22, p.subtitle ?? "", { size: 13, weight: 600, fill: "#475569" });
  if (p.badge) s += badge(400, 624, p.badge, acc, ink(acc), 16);
  return s;
}

export function jug(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const acc = p.accent;
  let s = shadow(c, 400, 672, 175, 14);
  s += rect(296, 148, 104, 70, { rx: 12, fill: c.lin([[lighten(acc, 0.2), 0], [darken(acc, 0.1), 1]]) });
  for (let y = 162; y < 214; y += 10) s += line(300, y, 396, y, { stroke: darken(acc, 0.25), strokeWidth: 1.2, opacity: 0.5 });
  s += path("M 290 214 L 410 214 L 430 234 L 500 234 Q 540 234 548 274 L 560 620 Q 562 656 526 656 L 274 656 Q 238 656 240 620 L 252 300 Q 256 252 290 214 Z", { fill: body(c, col) });
  s += path("M 442 264 L 506 264 Q 520 264 522 282 L 526 360 Q 527 376 512 376 L 454 376 Q 440 376 440 360 Z", { fill: darken(col, 0.5) });
  s += path("M 272 300 C 266 400 266 520 272 620", { fill: "none", stroke: "#ffffff", strokeWidth: 14, strokeLinecap: "round", opacity: 0.22 });
  s += rect(262, 404, 280, 200, { rx: 18, fill: "#ffffff", opacity: 0.96 });
  s += text(402, 442, p.brand, { size: fit(p.brand, 250, 26), weight: 800, fill: col });
  const r = rng(p.brand);
  for (let i = 0; i < 6; i++) {
    const x = 300 + r() * 50;
    const y = 470 + r() * 100;
    s += circle(x, y, 8 + r() * 12, { fill: "none", stroke: acc, strokeWidth: 3, opacity: 0.8 });
  }
  const t = textBlock(420, 492, p.title ?? "", 12, { size: 26, weight: 800, fill: darken(col, 0.3), maxLines: 2 });
  s += t.svg;
  s += text(420, t.endY + 26, p.subtitle ?? "", { size: 14, weight: 600, fill: "#475569" });
  if (p.badge) s += badge(420, 576, p.badge, acc, ink(acc), 18);
  return s;
}

export function kadai(c: Ctx, p: DrawParams): string {
  const col = p.color;
  let s = shadow(c, 400, 600, 250, 16);
  s += path("M 216 404 C 164 396 150 432 168 448 C 182 460 204 452 216 440", { fill: "none", stroke: "#111827", strokeWidth: 13, strokeLinecap: "round" });
  s += path("M 584 404 C 636 396 650 432 632 448 C 618 460 596 452 584 440", { fill: "none", stroke: "#111827", strokeWidth: 13, strokeLinecap: "round" });
  const bowl = "M 206 400 L 594 400 C 588 520 512 584 400 584 C 288 584 212 520 206 400 Z";
  s += path(bowl, { fill: c.lin([[lighten(col, 0.15), 0], [col, 0.5], [darken(col, 0.45), 1]], 0, 0, 0.3, 1) });
  s += path(bowl, { fill: c.pattern(12, 12, circle(3, 4, 1.4, { fill: lighten(col, 0.45), opacity: 0.6 }) + circle(9, 9, 1, { fill: darken(col, 0.5), opacity: 0.7 })) });
  s += path("M 250 430 C 270 500 320 540 380 552", { fill: "none", stroke: "#ffffff", strokeWidth: 10, strokeLinecap: "round", opacity: 0.12 });
  s += ellipse(400, 402, 196, 26, { fill: darken(col, 0.55) });
  s += path("M 214 398 C 236 294 564 294 586 398 Z", { fill: "#e0f2fe", opacity: 0.32, stroke: "#e2e8f0", strokeWidth: 3 });
  s += ellipse(400, 398, 190, 15, { fill: "none", stroke: metal(c, "#cbd5e1"), strokeWidth: 7 });
  s += path("M 262 368 C 282 330 330 314 382 312", { fill: "none", stroke: "#ffffff", strokeWidth: 9, strokeLinecap: "round", opacity: 0.6 });
  s += rect(392, 312, 16, 18, { fill: "#374151" });
  s += rect(370, 290, 60, 28, { rx: 11, fill: c.lin([["#4b5563", 0], ["#111827", 1]]) });
  s += circle(474, 342, 5, { fill: "#94a3b8" });
  s += ellipse(400, 500, 52, 14, { fill: p.accent, opacity: 0.85 });
  s += text(400, 506, p.brand.toUpperCase(), { size: 12, weight: 800, fill: "#111827", ls: 2 });
  return s;
}

export function cooker(c: Ctx, p: DrawParams): string {
  let s = shadow(c, 400, 650, 250, 16);
  s += path("M 258 432 L 214 432 Q 200 432 200 446 L 200 452 Q 200 466 214 466 L 258 466 Z", { fill: "#111827" });
  s += path("M 252 392 L 528 392 L 522 606 Q 518 634 490 634 L 290 634 Q 262 634 258 606 Z", { fill: metal(c, p.color) });
  s += rect(262, 598, 256, 36, { rx: 12, fill: c.lin([["#6b7280", 0], ["#374151", 1]]) });
  s += rect(298, 412, 18, 176, { rx: 9, fill: "#ffffff", opacity: 0.45 });
  s += text(390, 520, p.brand.toUpperCase(), { size: 17, weight: 800, fill: "#475569", ls: 3 });
  s += text(390, 546, "3 LITRE", { size: 13, weight: 700, fill: "#64748b", ls: 4 });
  s += ellipse(390, 392, 146, 20, { fill: metal(c, lighten(p.color, 0.2)) });
  s += path("M 252 392 C 270 348 510 348 528 392 Z", { fill: metal(c, lighten(p.color, 0.3)) });
  s += path("M 520 372 L 692 350 Q 714 348 716 368 L 716 380 Q 714 398 692 398 L 520 410 Z", { fill: c.lin([["#374151", 0], ["#0b0f19", 1]]) });
  s += path("M 500 350 L 662 334 Q 678 332 680 346 L 680 352 Q 678 364 662 364 L 502 372 Z", { fill: "#1f2937" });
  s += rect(384, 340, 12, 16, { fill: metal(c, "#9ca3af") });
  s += rect(374, 308, 32, 36, { rx: 8, fill: "#111827" });
  s += circle(390, 304, 10, { fill: "#1f2937" });
  s += circle(328, 372, 8, { fill: "#d1d5db", stroke: "#6b7280", strokeWidth: 2 });
  return s;
}

function contentFill(c: Ctx, kind: number): string {
  if (kind === 0) return c.pattern(12, 12, rect(0, 0, 12, 12, { fill: "#fbf7ec" }) + ellipse(4, 4, 4, 1.6, { fill: "#ffffff", stroke: "#e7dfc8", strokeWidth: 0.7, transform: "rotate(30 4 4)" }) + ellipse(9, 9, 4, 1.6, { fill: "#ffffff", stroke: "#e7dfc8", strokeWidth: 0.7, transform: "rotate(-40 9 9)" }));
  if (kind === 1) return c.pattern(10, 10, rect(0, 0, 10, 10, { fill: "#f2b632" }) + circle(3, 3, 3, { fill: "#f9d36a" }) + circle(8, 7, 3, { fill: "#f6c94e" }));
  if (kind === 2) return c.pattern(22, 16, rect(0, 0, 22, 16, { fill: "#f8c27a" }) + rect(2, 3, 16, 6, { rx: 2, fill: "#f4a84a", transform: "rotate(-20 10 6)" }) + rect(6, 9, 14, 5, { rx: 2, fill: "#e8953a", transform: "rotate(15 13 11)" }));
  if (kind === 3) return c.pattern(16, 16, rect(0, 0, 16, 16, { fill: "#6b3b1f" }) + ellipse(5, 5, 4.5, 3.2, { fill: "#8b4c27" }) + ellipse(12, 11, 4.5, 3.2, { fill: "#7a4021" }));
  return c.pattern(30, 30, rect(0, 0, 30, 30, { fill: "#e9c891" }) + circle(15, 15, 12, { fill: "#d9a85a", stroke: "#b9873e", strokeWidth: 1 }) + circle(12, 12, 1.5, { fill: "#8a5a22" }));
}

export function containers(c: Ctx, p: DrawParams): string {
  const items = [
    { x: 168, y: 330, w: 150, h: 290, kind: 0 },
    { x: 330, y: 262, w: 150, h: 358, kind: 1 },
    { x: 492, y: 360, w: 140, h: 260, kind: 2 },
  ];
  let s = shadow(c, 400, 636, 270, 14);
  for (const it of items) {
    s += rect(it.x, it.y, it.w, it.h, { rx: 18, fill: "#ffffff", opacity: 0.55, stroke: "#cbd5e1", strokeWidth: 3 });
    s += rect(it.x + 9, it.y + it.h * 0.26, it.w - 18, it.h * 0.74 - 9, { rx: 12, fill: contentFill(c, it.kind) });
    s += rect(it.x + 12, it.y + 14, 10, it.h - 30, { rx: 5, fill: "#ffffff", opacity: 0.55 });
    s += rect(it.x - 7, it.y - 26, it.w + 14, 36, { rx: 10, fill: c.lin([[lighten(p.color, 0.15), 0], [darken(p.color, 0.12), 1]]) });
    s += rect(it.x + it.w / 2 - 18, it.y + 6, 36, 14, { rx: 4, fill: darken(p.color, 0.2) });
  }
  s += text(406, 296, p.brand.toUpperCase(), { size: 13, weight: 800, fill: darken(p.color, 0.35), ls: 3 });
  return s;
}

export function glassjars(c: Ctx, p: DrawParams): string {
  const wood = p.color;
  const jars = [
    { x: 170, h: 300, kind: 3 },
    { x: 330, h: 370, kind: 2 },
    { x: 490, h: 270, kind: 4 },
  ];
  let s = shadow(c, 400, 640, 270, 14);
  for (const j of jars) {
    const y = 630 - j.h;
    s += rect(j.x, y, 140, j.h, { rx: 26, fill: "#ffffff", opacity: 0.4, stroke: "#d6d3d1", strokeWidth: 3 });
    s += rect(j.x + 10, y + j.h * 0.22, 120, j.h * 0.78 - 10, { rx: 18, fill: contentFill(c, j.kind) });
    s += rect(j.x + 14, y + 20, 10, j.h - 40, { rx: 5, fill: "#ffffff", opacity: 0.5 });
    s += rect(j.x + 2, y - 4, 136, 10, { rx: 3, fill: "#e5e7eb" });
    s += rect(j.x - 4, y - 44, 148, 44, { rx: 12, fill: c.lin([[lighten(wood, 0.2), 0], [wood, 0.5], [darken(wood, 0.2), 1]]) });
    s += path(`M ${j.x + 10} ${y - 30} q 40 -6 80 0 t 50 0 M ${j.x + 6} ${y - 16} q 50 6 90 0 t 40 2`, { fill: "none", stroke: darken(wood, 0.3), strokeWidth: 1.5, opacity: 0.6 });
  }
  return s;
}

export function dispenser(c: Ctx, p: DrawParams): string {
  const col = p.color;
  let s = shadow(c, 400, 658, 130, 13);
  const bodyD = "M 320 330 C 312 300 336 284 360 284 L 440 284 C 464 284 488 300 480 330 L 492 604 Q 494 646 452 646 L 348 646 Q 306 646 308 604 Z";
  s += path(bodyD, { fill: c.lin([[lighten(col, 0.28), 0], [col, 0.5], [darken(col, 0.2), 1]], 0, 0, 1, 0.3) });
  s += path(bodyD, { fill: c.pattern(9, 9, circle(2, 3, 1, { fill: darken(col, 0.35), opacity: 0.35 }) + circle(7, 7, 0.8, { fill: lighten(col, 0.5), opacity: 0.5 })) });
  for (const y of [400, 430, 460]) s += path(`M 316 ${y} Q 400 ${y + 10} 486 ${y}`, { fill: "none", stroke: darken(col, 0.15), strokeWidth: 2, opacity: 0.6 });
  s += path("M 340 332 C 334 420 334 520 342 600", { fill: "none", stroke: "#ffffff", strokeWidth: 12, strokeLinecap: "round", opacity: 0.28 });
  s += rect(366, 252, 68, 36, { rx: 8, fill: metal(c, p.accent) });
  s += rect(392, 214, 16, 42, { fill: metal(c, p.accent) });
  s += rect(354, 188, 92, 32, { rx: 10, fill: metal(c, p.accent) });
  s += path("M 440 194 L 508 194 Q 518 194 518 204 L 518 212 L 440 214 Z", { fill: metal(c, p.accent) });
  s += text(400, 590, p.brand.toUpperCase(), { size: 13, weight: 800, fill: darken(col, 0.35), ls: 3, opacity: 0.7 });
  return s;
}

export function towels(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const terry = c.pattern(5, 5, line(2.5, 0, 2.5, 5, { stroke: darken(col, 0.18), strokeWidth: 1.4, opacity: 0.55 }));
  const fold = (y: number, w: number, shade: number) => {
    const x = 400 - w / 2;
    const tone = shade > 0 ? lighten(col, shade) : darken(col, -shade);
    return (
      rect(x, y, w, 76, { rx: 16, fill: c.lin([[lighten(tone, 0.12), 0], [tone, 0.5], [darken(tone, 0.2), 1]]) }) +
      rect(x, y, w, 76, { rx: 16, fill: terry }) +
      rect(x + 4, y + 4, w - 8, 14, { rx: 7, fill: "#ffffff", opacity: 0.22 }) +
      rect(x, y + 50, w, 12, { fill: p.accent, opacity: 0.75 })
    );
  };
  let s = shadow(c, 400, 622, 230, 14);
  s += fold(534, 400, -0.05) + fold(458, 372, 0.06);
  s += rect(288, 380, 224, 82, { rx: 41, fill: c.lin([[lighten(col, 0.2), 0], [col, 0.6], [darken(col, 0.25), 1]]) });
  s += rect(288, 380, 224, 82, { rx: 41, fill: terry });
  s += ellipse(512, 421, 22, 41, { fill: darken(col, 0.2) });
  s += path("M 512 400 C 528 404 528 438 512 440 C 500 442 498 418 512 416 C 520 416 520 428 512 428", { fill: "none", stroke: darken(col, 0.45), strokeWidth: 2.5 });
  s += text(400, 606, p.brand.toUpperCase(), { size: 14, weight: 800, fill: "#ffffff", ls: 4, opacity: 0.9 });
  return s;
}

export function cushion(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const acc = p.accent;
  const shape = "M 220 230 Q 400 198 580 230 Q 612 410 580 590 Q 400 622 220 590 Q 188 410 220 230 Z";
  let s = shadow(c, 410, 626, 230, 14);
  s += g(
    path(shape, { fill: acc }) + path(shape, { fill: c.pattern(28, 28, rect(0, 0, 14, 28, { fill: lighten(acc, 0.25), opacity: 0.6 })) }) + path(shape, { fill: "none", stroke: darken(acc, 0.3), strokeWidth: 5 }),
    { transform: "translate(84 -70) rotate(8 400 410) scale(0.86)" },
  );
  const diamond =
    rect(0, 0, 64, 64, { fill: col }) +
    poly([[32, 6], [58, 32], [32, 58], [6, 32]], { fill: lighten(col, 0.55), opacity: 0.95 }) +
    poly([[32, 18], [46, 32], [32, 46], [18, 32]], { fill: acc }) +
    circle(0, 0, 4, { fill: lighten(col, 0.55) }) + circle(64, 0, 4, { fill: lighten(col, 0.55) }) +
    circle(0, 64, 4, { fill: lighten(col, 0.55) }) + circle(64, 64, 4, { fill: lighten(col, 0.55) });
  s += path(shape, { fill: c.pattern(64, 64, diamond) });
  s += path(shape, { fill: c.rad([["#ffffff", 0, 0.2], ["#ffffff", 0.45, 0], ["#000000", 1, 0.28]]) });
  s += path(shape, { fill: "none", stroke: darken(col, 0.35), strokeWidth: 6 });
  for (const [x, y, a] of [[220, 230, 225], [580, 230, 315], [580, 590, 45], [220, 590, 135]] as Array<[number, number, number]>) {
    let fringe = "";
    for (let i = -2; i <= 2; i++) fringe += line(0, 0, i * 6, 30, { stroke: darken(col, 0.2), strokeWidth: 3, strokeLinecap: "round" });
    s += g(fringe, { transform: `translate(${x} ${y}) rotate(${a - 180})` });
  }
  return s;
}

export function clock(c: Ctx, p: DrawParams): string {
  const wood = p.color;
  let s = circle(412, 418, 232, { fill: "#0f172a", opacity: 0.22, filter: c.blur(16) });
  s += circle(400, 400, 232, { fill: c.lin([[lighten(wood, 0.25), 0], [wood, 0.5], [darken(wood, 0.3), 1]], 0, 0, 1, 1) });
  for (let r = 214; r < 232; r += 6) s += circle(400, 400, r, { fill: "none", stroke: darken(wood, 0.3), strokeWidth: 1, opacity: 0.35 });
  s += circle(400, 400, 206, { fill: "#fbfaf7" });
  s += circle(400, 400, 203, { fill: "none", stroke: "#000000", strokeWidth: 8, opacity: 0.06 });
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const hour = i % 5 === 0;
    const quarter = i % 15 === 0;
    const r1 = quarter ? 160 : hour ? 172 : 186;
    s += line(400 + Math.sin(a) * r1, 400 - Math.cos(a) * r1, 400 + Math.sin(a) * 194, 400 - Math.cos(a) * 194, {
      stroke: "#1c1917",
      strokeWidth: quarter ? 9 : hour ? 6 : 2,
      strokeLinecap: "round",
    });
  }
  s += text(400, 318, p.brand.toUpperCase(), { size: 15, weight: 700, fill: "#57534e", ls: 4 });
  s += text(400, 500, "SILENT SWEEP", { size: 11, weight: 700, fill: "#a8a29e", ls: 3 });
  const hand = (deg: number, len: number, w: number, color: string, tail = 0) => {
    const a = (deg * Math.PI) / 180;
    return line(400 - Math.sin(a) * tail, 400 + Math.cos(a) * tail, 400 + Math.sin(a) * len, 400 - Math.cos(a) * len, {
      stroke: color,
      strokeWidth: w,
      strokeLinecap: "round",
    });
  };
  s += hand(304, 112, 12, "#1c1917") + hand(51, 166, 8, "#1c1917") + hand(200, 178, 3, p.accent, 34);
  s += circle(400, 400, 12, { fill: "#1c1917" }) + circle(400, 400, 5, { fill: p.accent });
  s += path("M 252 300 A 190 190 0 0 1 380 214", { fill: "none", stroke: "#ffffff", strokeWidth: 14, strokeLinecap: "round", opacity: 0.55 });
  return s;
}

export function toothpaste(c: Ctx, p: DrawParams): string {
  const col = p.color;
  let s = shadow(c, 410, 600, 260, 14);
  s += poly([[210, 300], [240, 278], [612, 278], [590, 300]], { fill: lighten(col, 0.2) });
  s += poly([[590, 300], [612, 278], [612, 428], [590, 450]], { fill: darken(col, 0.25) });
  s += rect(210, 300, 380, 150, { rx: 6, fill: body(c, col, false) });
  s += text(400, 354, p.brand, { size: fit(p.brand, 300, 30), weight: 800, fill: "#ffffff" });
  s += text(400, 390, p.title ?? "", { size: fit(p.title ?? "", 330, 22), weight: 700, fill: "#ffffff", opacity: 0.92 });
  s += ellipse(262, 410, 26, 12, { fill: "#86efac", opacity: 0.9, transform: "rotate(-20 262 410)" });
  s += g(
    rect(170, 488, 66, 84, { rx: 12, fill: "#ffffff", stroke: "#e5e7eb", strokeWidth: 2 }) +
      path("M 236 496 L 270 478 L 270 580 L 236 562 Z", { fill: "#f1f5f9" }) +
      path("M 270 478 L 592 458 L 620 458 L 620 600 L 592 600 L 270 580 Z", { fill: c.lin([["#ffffff", 0], ["#e2e8f0", 1]]) }) +
      path("M 270 516 L 596 504 L 596 548 L 270 546 Z", { fill: col }) +
      rect(592, 452, 36, 154, { fill: c.pattern(6, 154, rect(0, 0, 6, 154, { fill: "#f1f5f9" }) + line(3, 0, 3, 154, { stroke: "#cbd5e1", strokeWidth: 2 })) }) +
      text(430, 500, p.brand, { size: fit(p.brand, 240, 24), weight: 800, fill: col }) +
      text(430, 534, p.subtitle ?? "", { size: 16, weight: 700, fill: "#ffffff" }),
    { transform: "rotate(-5 400 530)" },
  );
  if (p.badge) s += badge(600, 228, p.badge, p.accent === "#f8fafc" ? "#0f172a" : p.accent, undefined, 18);
  return s;
}

export function tissuebox(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const acc = p.accent;
  let s = shadow(c, 420, 606, 230, 14);
  s += poly([[560, 360], [636, 300], [636, 530], [560, 590]], { fill: darken(col, 0.2) });
  s += poly([[220, 360], [296, 300], [636, 300], [560, 360]], { fill: lighten(col, 0.3) });
  s += rect(220, 360, 340, 230, { fill: body(c, col, false) });
  const leaf = path("M 10 30 C 10 14 24 4 40 6 C 40 22 28 34 10 30 Z", { fill: "#ffffff", opacity: 0.35 }) + path("M 12 28 L 36 10", { stroke: "#ffffff", strokeWidth: 1.5, opacity: 0.5 });
  s += rect(220, 360, 340, 230, { fill: c.pattern(52, 46, leaf) });
  s += ellipse(428, 330, 118, 17, { fill: darken(col, 0.5) });
  s += path("M 340 332 C 352 264 404 236 426 196 C 438 238 472 252 520 232 C 498 278 508 310 500 336 C 460 344 380 344 340 332 Z", { fill: "#ffffff", stroke: "#e2e8f0", strokeWidth: 2 });
  s += path("M 426 196 C 420 250 430 300 440 336", { fill: "none", stroke: "#e2e8f0", strokeWidth: 2 });
  s += rect(220, 468, 340, 76, { fill: "#ffffff", opacity: 0.94 });
  s += text(330, 502, p.brand, { size: fit(p.brand, 180, 24), weight: 800, fill: acc });
  s += text(330, 528, p.title ?? "", { size: 14, weight: 700, fill: "#475569" });
  s += circle(500, 506, 30, { fill: acc });
  s += text(500, 504, "3", { size: 22, weight: 800, fill: "#ffffff" }) + text(500, 522, "PLY", { size: 10, weight: 800, fill: "#ffffff" });
  return s;
}

export function toiletrolls(c: Ctx, p: DrawParams): string {
  const acc = p.accent;
  let s = shadow(c, 400, 606, 230, 14);
  s += rect(184, 268, 432, 320, { rx: 34, fill: acc, opacity: 0.12, stroke: acc, strokeOpacity: 0.4, strokeWidth: 3 });
  const quilt = c.pattern(10, 10, circle(5, 5, 1.4, { fill: "#cbd5e1", opacity: 0.8 }));
  for (const cy of [350, 504]) {
    for (const cx of [270, 400, 530]) {
      s += circle(cx, cy, 68, { fill: c.rad([["#ffffff", 0], ["#f8fafc", 0.6], ["#e2e8f0", 1]]) });
      s += circle(cx, cy, 68, { fill: quilt, opacity: 0.7 });
      s += circle(cx, cy, 20, { fill: "#d6c7a8", stroke: "#b59b6b", strokeWidth: 2 });
      s += circle(cx, cy, 11, { fill: "#8b7355" });
    }
  }
  s += path("M 206 300 L 330 280 L 230 560 Z", { fill: "#ffffff", opacity: 0.2 });
  s += rect(244, 396, 312, 70, { rx: 14, fill: acc });
  s += text(400, 428, p.brand, { size: fit(p.brand, 280, 28), weight: 800, fill: "#ffffff" });
  s += text(400, 454, p.title ?? "", { size: 15, weight: 700, fill: "#ffffff", opacity: 0.92 });
  return s;
}

export function bulb(c: Ctx, p: DrawParams): string {
  const acc = p.accent;
  let s = circle(400, 320, 240, { fill: c.rad([[acc, 0, 0.75], [acc, 0.5, 0.25], [acc, 1, 0]]) });
  s += shadow(c, 400, 640, 120, 12);
  s += path("M 400 140 C 506 140 566 214 566 306 C 566 378 520 420 494 460 L 306 460 C 280 420 234 378 234 306 C 234 214 294 140 400 140 Z", {
    fill: c.rad([["#ffffff", 0], ["#fffbea", 0.6], ["#e7e5e4", 1]], 0.5, 0.42, 0.6),
    stroke: "#e7e5e4",
    strokeWidth: 2,
  });
  s += path("M 300 244 C 310 204 350 178 392 172", { fill: "none", stroke: "#ffffff", strokeWidth: 12, strokeLinecap: "round", opacity: 0.9 });
  s += path("M 306 460 L 494 460 L 474 524 L 326 524 Z", { fill: c.lin([["#f8fafc", 0], ["#cbd5e1", 1]]) });
  for (let y = 474; y < 520; y += 12) s += line(316 + (y - 460) * 0.3, y, 484 - (y - 460) * 0.3, y, { stroke: "#94a3b8", strokeWidth: 1.5, opacity: 0.6 });
  s += text(400, 500, "9W", { size: 18, weight: 800, fill: "#475569" });
  s += rect(344, 522, 112, 86, { rx: 8, fill: metal(c, "#cbd5e1") });
  for (let y = 536; y < 600; y += 14) s += line(346, y, 454, y, { stroke: "#94a3b8", strokeWidth: 2 });
  s += rect(328, 560, 18, 11, { rx: 2, fill: metal(c, "#9ca3af") }) + rect(454, 560, 18, 11, { rx: 2, fill: metal(c, "#9ca3af") });
  s += circle(380, 612, 7, { fill: "#a16207" }) + circle(420, 612, 7, { fill: "#a16207" });
  s += circle(600, 560, 58, { fill: p.color === "#f8fafc" ? "#0f172a" : p.color });
  s += text(600, 552, "PACK", { size: 15, weight: 800, fill: "#ffffff", ls: 2 }) + text(600, 580, "OF 4", { size: 22, weight: 800, fill: acc });
  s += text(400, 690, p.brand.toUpperCase(), { size: 16, weight: 800, fill: "#475569", ls: 5 });
  return s;
}

export function stringlights(c: Ctx, p: DrawParams): string {
  const acc = p.accent;
  let s = "";
  const glow = c.blur(10);
  const curves: Array<[number, number, number, number, number]> = [
    [40, 210, 760, 190, 170],
    [40, 400, 760, 380, 150],
    [40, 570, 760, 560, 110],
  ];
  for (const [x1, y1, x2, y2, sag] of curves) {
    const cx = (x1 + x2) / 2;
    const cy = 2 * ((y1 + y2) / 2 + sag) - (y1 + y2) / 2;
    s += path(`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`, { fill: "none", stroke: "#a8a29e", strokeWidth: 2.5, opacity: 0.8 });
    for (let i = 1; i < 18; i++) {
      const t = i / 18;
      const x = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t ** 2 * x2;
      const y = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t ** 2 * y2;
      s += circle(x, y + 6, 20, { fill: acc, opacity: 0.55, filter: glow });
      s += circle(x, y + 6, 7, { fill: lighten(acc, 0.55) });
    }
  }
  s += rect(520, 650, 230, 60, { rx: 14, fill: "#ffffff", opacity: 0.12 });
  s += text(635, 678, p.brand.toUpperCase(), { size: 15, weight: 800, fill: "#fef3c7", ls: 3 });
  s += text(635, 698, "100 LED · 10 m", { size: 13, weight: 600, fill: "#fde68a" });
  return s;
}

export function extension(c: Ctx, p: DrawParams): string {
  let s = shadow(c, 420, 520, 280, 14);
  s += path("M 160 420 C 96 420 76 486 116 524 C 156 562 128 616 74 626", { fill: "none", stroke: "#cbd5e1", strokeWidth: 18, strokeLinecap: "round" });
  s += path("M 160 420 C 96 420 76 486 116 524 C 156 562 128 616 74 626", { fill: "none", stroke: "#f8fafc", strokeWidth: 12, strokeLinecap: "round" });
  s += rect(36, 610, 48, 40, { rx: 8, fill: "#f8fafc", stroke: "#cbd5e1", strokeWidth: 2 });
  s += rect(150, 382, 520, 120, { rx: 30, fill: "#cbd5e1" });
  s += rect(150, 352, 520, 136, { rx: 36, fill: c.lin([["#ffffff", 0], ["#e2e8f0", 1]]) });
  for (let i = 0; i < 4; i++) {
    const cx = 230 + i * 92;
    s += rect(cx - 34, 386, 68, 68, { rx: 16, fill: c.lin([["#e2e8f0", 0], ["#f8fafc", 1]]), stroke: "#cbd5e1", strokeWidth: 2 });
    s += circle(cx, 406, 7, { fill: "#334155" }) + circle(cx - 14, 432, 5, { fill: "#334155" }) + circle(cx + 14, 432, 5, { fill: "#334155" });
  }
  s += rect(594, 384, 32, 12, { rx: 2, fill: "#1f2937" });
  s += text(610, 412, "USB", { size: 10, weight: 800, fill: "#64748b" });
  s += rect(588, 422, 44, 52, { rx: 9, fill: c.lin([[lighten(p.accent, 0.2), 0], [darken(p.accent, 0.1), 1]]) });
  s += circle(644, 378, 5, { fill: "#22c55e" });
  s += text(410, 480, p.brand.toUpperCase(), { size: 12, weight: 800, fill: "#64748b", ls: 3 });
  return s;
}

export function dustbin(c: Ctx, p: DrawParams): string {
  let s = shadow(c, 400, 672, 160, 13);
  s += path("M 352 640 L 448 640 L 458 674 L 342 674 Z", { fill: "#111827" });
  s += rect(294, 626, 212, 28, { rx: 10, fill: "#1f2937" });
  s += path("M 282 300 L 518 300 L 504 630 L 296 630 Z", { fill: metal(c, p.color) });
  s += path("M 282 300 L 518 300 L 504 630 L 296 630 Z", { fill: c.pattern(4, 4, line(0, 2, 4, 2, { stroke: "#ffffff", strokeWidth: 0.8, opacity: 0.12 })) });
  s += rect(310, 320, 16, 290, { rx: 8, fill: "#ffffff", opacity: 0.35 });
  s += rect(268, 288, 264, 20, { rx: 10, fill: metal(c, darken(p.color, 0.1)) });
  s += path("M 274 292 C 280 234 520 234 526 292 Z", { fill: metal(c, lighten(p.color, 0.15)) });
  s += path("M 310 270 C 340 252 400 246 450 250", { fill: "none", stroke: "#ffffff", strokeWidth: 7, strokeLinecap: "round", opacity: 0.5 });
  s += text(400, 560, p.brand.toUpperCase(), { size: 15, weight: 800, fill: "#475569", ls: 3 });
  s += text(400, 582, "12 L", { size: 13, weight: 700, fill: "#64748b" });
  return s;
}

export const householdDrawers = {
  spray, jug, kadai, cooker, containers, glassjars, dispenser, towels, cushion, clock, toothpaste, tissuebox, toiletrolls, bulb, stringlights, extension, dustbin,
};
