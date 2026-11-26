import { Ctx, DrawParams, circle, darken, ellipse, g, lighten, line, metal, mix, path, poly, rect, shadow, text } from "./core";

/** Horizontal light → shadow overlay that gives flat garments some volume. */
function volume(c: Ctx, d: string, strength = 1): string {
  return path(d, {
    fill: c.lin(
      [
        ["#ffffff", 0, 0.16 * strength],
        ["#ffffff", 0.35, 0],
        ["#000000", 0.7, 0],
        ["#000000", 1, 0.16 * strength],
      ],
      0, 0, 1, 0.2,
    ),
  });
}

const stitch = (d: string, color: string, width = 1.6) =>
  path(d, { fill: "none", stroke: color, strokeWidth: width, strokeDasharray: "6 5", strokeLinecap: "round", opacity: 0.85 });

function twill(c: Ctx, col: string): string {
  return c.pattern(6, 6, line(0, 6, 6, 0, { stroke: lighten(col, 0.25), strokeWidth: 1.2, opacity: 0.35 }));
}

// ---------------------------------------------------------------- tops

const TEE = "M 345 168 Q 400 222 455 168 L 545 192 L 655 300 L 592 362 L 552 322 L 556 640 Q 400 656 244 640 L 248 322 L 208 362 L 145 300 L 255 192 Z";
const TEE_OVERSIZED = "M 340 165 Q 400 218 460 165 L 570 190 L 680 330 L 610 385 L 568 345 L 572 650 Q 400 664 228 650 L 232 345 L 190 385 L 120 330 L 230 190 Z";

export function tshirt(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const over = p.style === "oversized";
  const d = over ? TEE_OVERSIZED : TEE;
  const trim = darken(col, 0.18);
  let s = shadow(c, 400, 676, 230, 14, 0.16);
  s += path(d, { fill: col });
  s += volume(c, d);
  if (over) {
    s += path("M 340 165 Q 400 218 460 165 Q 400 184 340 165 Z", { fill: darken(col, 0.3) });
    s += path("M 340 165 Q 400 218 460 165", { fill: "none", stroke: trim, strokeWidth: 10 });
    s += stitch("M 132 316 L 198 372", darken(col, 0.3)) + stitch("M 668 316 L 602 372", darken(col, 0.3));
    s += stitch("M 232 632 Q 400 646 568 632", darken(col, 0.3));
    // chest print: sunrise over mountains
    s += circle(400, 318, 64, { fill: p.accent });
    s += poly([[322, 372], [372, 312], [404, 346], [436, 300], [490, 372]], { fill: darken(p.accent, 0.55) });
    s += rect(320, 370, 160, 6, { fill: col });
    s += text(400, 410, "STAY CURIOUS", { size: 19, weight: 800, fill: darken(p.accent, 0.5), ls: 4 });
  } else {
    s += path("M 345 168 Q 400 222 455 168 Q 400 186 345 168 Z", { fill: darken(col, 0.35) });
    s += path("M 345 168 Q 400 222 455 168", { fill: "none", stroke: trim, strokeWidth: 10 });
    s += stitch("M 158 288 L 221 349", lighten(col, 0.25)) + stitch("M 642 288 L 579 349", lighten(col, 0.25));
    s += stitch("M 248 624 Q 400 640 552 624", lighten(col, 0.25));
    s += rect(395, 236, 10, 14, { rx: 2, fill: p.accent, opacity: 0.9 });
  }
  return s;
}

const SHIRT = "M 352 152 L 448 152 L 548 182 L 652 520 L 598 548 L 556 318 L 560 652 Q 400 668 240 652 L 244 318 L 202 548 L 148 520 L 252 182 Z";

export function shirt(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const checked = p.motif === "check";
  const edge = darken(col, 0.3);
  let s = shadow(c, 400, 684, 250, 14, 0.16);
  s += path(SHIRT, { fill: col });
  if (checked) {
    const tile =
      rect(0, 0, 48, 16, { fill: darken(p.accent, 0.1), opacity: 0.55 }) +
      rect(0, 0, 16, 48, { fill: darken(p.accent, 0.1), opacity: 0.55 }) +
      rect(0, 30, 48, 3, { fill: lighten(col, 0.55), opacity: 0.6 }) +
      rect(30, 0, 3, 48, { fill: lighten(col, 0.55), opacity: 0.6 });
    s += path(SHIRT, { fill: c.pattern(48, 48, tile) });
  }
  s += volume(c, SHIRT);
  // cuffs
  s += poly([[652, 520], [598, 548], [586, 510], [640, 482]], { fill: darken(col, 0.06), stroke: edge, strokeWidth: 1.5 });
  s += poly([[148, 520], [202, 548], [214, 510], [160, 482]], { fill: darken(col, 0.06), stroke: edge, strokeWidth: 1.5 });
  // collar
  s += path("M 352 152 Q 400 136 448 152 L 444 168 Q 400 154 356 168 Z", { fill: darken(col, 0.14) });
  s += path("M 400 212 L 344 150 L 376 140 L 404 182 Z", { fill: lighten(col, 0.06), stroke: edge, strokeWidth: 1.5 });
  s += path("M 400 212 L 456 150 L 424 140 L 396 182 Z", { fill: lighten(col, 0.06), stroke: edge, strokeWidth: 1.5 });
  // placket & buttons
  s += rect(391, 200, 18, 456, { fill: lighten(col, 0.05), stroke: darken(col, 0.2), strokeWidth: 1 });
  for (const y of [236, 304, 372, 440, 508, 576]) {
    s += circle(400, y, 5.5, { fill: "#f8fafc", stroke: darken(col, 0.4), strokeWidth: 1.5 });
  }
  // pockets
  const pocket = (x: number) =>
    path(`M ${x} 282 L ${x + 68} 282 L ${x + 68} 352 L ${x + 34} 366 L ${x} 352 Z`, { fill: "none", stroke: edge, strokeWidth: 1.6 });
  s += pocket(446);
  if (checked) {
    s += pocket(286);
    s += path("M 446 276 L 514 276 L 514 300 L 480 310 L 446 300 Z", { fill: col, stroke: edge, strokeWidth: 1.5 });
    s += path("M 286 276 L 354 276 L 354 300 L 320 310 L 286 300 Z", { fill: col, stroke: edge, strokeWidth: 1.5 });
  }
  s += stitch("M 244 636 Q 400 652 556 636", edge, 1.4);
  return s;
}

const TOP_BODY = "M 352 178 Q 400 232 448 178 L 506 194 C 512 240 516 270 522 300 C 520 380 508 430 522 520 L 540 610 Q 400 632 260 610 L 278 520 C 292 430 280 380 278 300 C 284 270 288 240 294 194 Z";
const KURTI = "M 360 165 L 440 165 L 520 190 L 604 400 L 558 420 L 528 300 L 544 702 L 256 702 L 272 300 L 242 420 L 196 400 L 280 190 Z";

export function top(c: Ctx, p: DrawParams): string {
  const col = p.color;
  if (p.style === "kurti") {
    let s = shadow(c, 400, 716, 230, 12, 0.16);
    s += path(KURTI, { fill: col });
    const flower =
      circle(14, 14, 3.2, { fill: p.accent }) +
      [0, 72, 144, 216, 288].map((a) => {
        const r = (a * Math.PI) / 180;
        return circle(14 + Math.cos(r) * 7, 14 + Math.sin(r) * 7, 4, { fill: p.accent, opacity: 0.9 });
      }).join("") +
      ellipse(42, 40, 4, 8, { fill: lighten(col, 0.45), transform: "rotate(35 42 40)" }) +
      circle(44, 14, 2, { fill: p.accent, opacity: 0.8 }) +
      circle(14, 44, 2, { fill: p.accent, opacity: 0.8 });
    s += path(KURTI, { fill: c.pattern(56, 56, flower), opacity: 0.85 });
    const borderClip = c.clip(path(KURTI));
    const zig = c.pattern(24, 40, rect(0, 0, 24, 40, { fill: darken(col, 0.15) }) + path("M 0 30 L 12 10 L 24 30", { fill: "none", stroke: p.accent, strokeWidth: 3 }));
    s += g(rect(240, 662, 320, 44, { fill: zig }), { clipPath: borderClip });
    s += volume(c, KURTI);
    s += poly([[604, 400], [558, 420], [550, 392], [596, 372]], { fill: zig });
    s += poly([[196, 400], [242, 420], [250, 392], [204, 372]], { fill: zig });
    s += rect(360, 148, 80, 24, { rx: 7, fill: darken(col, 0.18) });
    s += rect(392, 172, 16, 130, { fill: darken(col, 0.08), stroke: darken(col, 0.3), strokeWidth: 1 });
    for (const y of [196, 236, 276]) s += circle(400, y, 5, { fill: "#f8fafc" });
    s += line(268, 610, 262, 702, { stroke: darken(col, 0.4), strokeWidth: 3 });
    s += line(532, 610, 538, 702, { stroke: darken(col, 0.4), strokeWidth: 3 });
    return s;
  }
  let s = shadow(c, 400, 640, 200, 12, 0.16);
  const ruffle = (d: string, shade: number) => path(d, { fill: lighten(col, shade), stroke: darken(col, 0.18), strokeWidth: 1.5 });
  s += ruffle("M 510 232 C 548 240 584 272 598 322 Q 584 334 572 322 Q 558 340 544 326 Q 532 340 524 322 Z", -0.02);
  s += ruffle("M 290 232 C 252 240 216 272 202 322 Q 216 334 228 322 Q 242 340 256 326 Q 268 340 276 322 Z", -0.02);
  s += path(TOP_BODY, { fill: col });
  s += volume(c, TOP_BODY);
  s += ruffle("M 506 194 C 560 205 600 245 614 300 Q 600 312 588 300 Q 574 318 560 304 Q 546 320 532 302 L 522 300 C 516 270 512 240 506 194 Z", 0.06);
  s += ruffle("M 294 194 C 240 205 200 245 186 300 Q 200 312 212 300 Q 226 318 240 304 Q 254 320 268 302 L 278 300 C 284 270 288 240 294 194 Z", 0.06);
  s += path("M 352 178 Q 400 232 448 178 Q 400 196 352 178 Z", { fill: darken(col, 0.3) });
  s += path("M 352 178 Q 400 232 448 178", { fill: "none", stroke: darken(col, 0.12), strokeWidth: 7 });
  s += ellipse(400, 224, 6, 13, { fill: darken(col, 0.38) });
  for (const x of [372, 386, 414, 428]) s += line(x, 214, x + (x - 400) * 0.15, 300, { stroke: darken(col, 0.18), strokeWidth: 1.4, opacity: 0.6 });
  s += circle(400, 205, 4, { fill: p.accent });
  return s;
}

const WRAP = "M 362 160 L 400 258 L 438 160 L 482 172 L 532 232 L 500 264 L 470 242 C 466 280 461 312 458 334 C 522 452 560 560 576 676 Q 400 704 224 676 C 240 560 278 452 342 334 C 339 312 334 280 330 242 L 300 264 L 268 232 L 318 172 Z";
const MAXI = "M 360 160 Q 400 205 440 160 L 470 166 C 474 200 478 230 486 262 C 482 290 470 318 468 340 C 530 470 570 600 590 730 Q 400 752 210 730 C 230 600 270 470 332 340 C 330 318 318 290 314 262 C 322 230 326 200 330 166 Z";

export function dress(c: Ctx, p: DrawParams): string {
  const col = p.color;
  if (p.style === "maxi") {
    let s = shadow(c, 400, 746, 210, 12, 0.16);
    s += path(MAXI, { fill: col });
    s += volume(c, MAXI);
    s += rect(343, 150, 10, 24, { rx: 4, fill: darken(col, 0.2) }) + rect(447, 150, 10, 24, { rx: 4, fill: darken(col, 0.2) });
    for (let y = 214; y <= 322; y += 12) s += path(`M ${334 - (y - 214) * 0.05} ${y} Q 400 ${y + 6} ${466 + (y - 214) * 0.05} ${y}`, { fill: "none", stroke: darken(col, 0.18), strokeWidth: 1.2, opacity: 0.7 });
    const tier = (y: number, half: number) => path(`M ${400 - half} ${y} Q 400 ${y + 16} ${400 + half} ${y}`, { fill: "none", stroke: darken(col, 0.3), strokeWidth: 2.2 });
    s += tier(470, 110) + tier(590, 152);
    for (let i = 0; i < 11; i++) s += line(300 + i * 20, 478, 296 + i * 20.8, 520, { stroke: darken(col, 0.2), strokeWidth: 1.2, opacity: 0.5 });
    s += path("M 300 600 C 300 640 296 690 290 730", { fill: "none", stroke: lighten(col, 0.2), strokeWidth: 3, opacity: 0.5 });
    s += path("M 470 600 C 476 640 484 690 492 730", { fill: "none", stroke: darken(col, 0.25), strokeWidth: 3, opacity: 0.5 });
    s += ellipse(400, 360, 76, 8, { fill: p.accent, opacity: 0.85 });
    return s;
  }
  let s = shadow(c, 400, 702, 220, 12, 0.16);
  s += path(WRAP, { fill: col });
  const flowerTile = (() => {
    let t = "";
    const blooms: Array<[number, number, string]> = [[16, 18, p.accent], [52, 50, lighten(p.accent, 0.4)], [58, 12, mix(p.accent, "#fde68a", 0.6)]];
    for (const [x, y, color] of blooms) {
      for (let k = 0; k < 5; k++) {
        const a = (k * 72 * Math.PI) / 180;
        t += circle(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 4.6, { fill: color });
      }
      t += circle(x, y, 3, { fill: "#fde68a" });
    }
    t += ellipse(34, 36, 3, 7, { fill: mix(col, "#86efac", 0.55), transform: "rotate(40 34 36)" });
    t += ellipse(8, 52, 3, 6, { fill: mix(col, "#86efac", 0.55), transform: "rotate(-30 8 52)" });
    return t;
  })();
  s += path(WRAP, { fill: c.pattern(72, 72, flowerTile) });
  s += volume(c, WRAP);
  s += path("M 362 160 L 400 258 L 438 160 Q 400 178 362 160 Z", { fill: darken(col, 0.35) });
  s += path("M 400 258 C 420 290 440 316 456 330", { fill: "none", stroke: darken(col, 0.35), strokeWidth: 2.5 });
  s += path("M 338 326 L 462 326 L 464 346 L 336 346 Z", { fill: darken(col, 0.1) });
  s += path("M 350 346 C 420 450 470 560 522 690", { fill: "none", stroke: darken(col, 0.35), strokeWidth: 2.5 });
  s += circle(466, 336, 11, { fill: darken(col, 0.15) });
  s += path("M 466 344 C 474 380 480 410 472 452", { fill: "none", stroke: darken(col, 0.12), strokeWidth: 11, strokeLinecap: "round" });
  s += path("M 470 344 C 492 372 504 400 504 434", { fill: "none", stroke: darken(col, 0.12), strokeWidth: 9, strokeLinecap: "round" });
  return s;
}

// ---------------------------------------------------------------- outerwear

const HOODIE = "M 300 188 L 500 188 L 562 210 L 650 540 L 600 566 L 556 334 L 560 652 Q 400 668 240 652 L 244 334 L 200 566 L 150 540 L 238 210 Z";

export function hoodie(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const zip = p.style === "zip";
  const edge = darken(col, 0.3);
  let s = shadow(c, 400, 684, 250, 14, 0.16);
  s += path("M 316 214 C 292 120 348 66 400 66 C 452 66 508 120 484 214 Z", { fill: darken(col, 0.2) });
  s += path(HOODIE, { fill: col });
  s += volume(c, HOODIE);
  s += path("M 334 206 C 332 142 364 104 400 104 C 436 104 468 142 466 206 C 440 230 360 230 334 206 Z", { fill: darken(col, 0.42) });
  s += path("M 334 204 C 340 244 380 266 400 274 C 420 266 460 244 466 204", { fill: "none", stroke: darken(col, 0.12), strokeWidth: 12, strokeLinecap: "round" });
  // cuffs + hem rib
  const rib = c.pattern(8, 8, rect(0, 0, 8, 8, { fill: darken(col, 0.1) }) + line(4, 0, 4, 8, { stroke: darken(col, 0.25), strokeWidth: 1.5 }));
  s += poly([[650, 540], [600, 566], [591, 531], [641, 505]], { fill: rib });
  s += poly([[150, 540], [200, 566], [209, 531], [159, 505]], { fill: rib });
  s += path("M 241 616 L 559 616 L 560 652 Q 400 668 240 652 Z", { fill: rib });
  if (zip) {
    s += line(400, 272, 400, 650, { stroke: metal(c, "#9ca3af", true), strokeWidth: 7 });
    s += line(400, 272, 400, 650, { stroke: "#374151", strokeWidth: 2, strokeDasharray: "2 3" });
    s += rect(393, 280, 14, 30, { rx: 4, fill: metal(c, "#9ca3af") });
    s += path("M 300 470 C 312 520 316 560 316 600", { fill: "none", stroke: edge, strokeWidth: 3 });
    s += path("M 500 470 C 488 520 484 560 484 600", { fill: "none", stroke: edge, strokeWidth: 3 });
  } else {
    s += path("M 305 470 L 495 470 Q 505 470 508 482 L 528 590 L 272 590 L 292 482 Q 295 470 305 470 Z", { fill: lighten(col, 0.03), stroke: edge, strokeWidth: 2 });
    s += path("M 300 474 C 288 510 280 548 274 588", { fill: "none", stroke: darken(col, 0.4), strokeWidth: 3.5 });
    s += path("M 500 474 C 512 510 520 548 526 588", { fill: "none", stroke: darken(col, 0.4), strokeWidth: 3.5 });
    s += stitch("M 300 482 L 500 482", lighten(col, 0.2), 1.4);
  }
  s += path("M 384 266 L 376 366", { stroke: p.accent, strokeWidth: 5, strokeLinecap: "round" });
  s += path("M 416 266 L 424 366", { stroke: p.accent, strokeWidth: 5, strokeLinecap: "round" });
  s += rect(370, 360, 12, 22, { rx: 3, fill: metal(c, "#9ca3af") }) + rect(418, 360, 12, 22, { rx: 3, fill: metal(c, "#9ca3af") });
  return s;
}

const PUFFER = "M 330 160 L 470 160 L 560 196 L 662 548 L 606 576 L 556 330 L 562 662 Q 400 676 238 662 L 244 330 L 194 576 L 138 548 L 240 196 Z";

export function puffer(c: Ctx, p: DrawParams): string {
  const col = p.color;
  let s = shadow(c, 400, 694, 260, 14, 0.18);
  s += path(PUFFER, { fill: col });
  const clip = c.clip(path(PUFFER));
  const band = c.lin([[lighten(col, 0.22), 0], [col, 0.45], [darken(col, 0.35), 1]]);
  let bands = "";
  for (let y = 196; y < 690; y += 58) {
    bands += rect(110, y, 580, 58, { fill: band });
    bands += line(110, y, 690, y, { stroke: darken(col, 0.45), strokeWidth: 2.5 });
  }
  s += g(bands, { clipPath: clip });
  s += volume(c, PUFFER, 0.8);
  s += rect(334, 118, 132, 64, { rx: 20, fill: c.lin([[lighten(col, 0.12), 0], [darken(col, 0.2), 1]]) });
  s += line(400, 124, 400, 660, { stroke: metal(c, "#9ca3af", true), strokeWidth: 5 });
  s += rect(392, 130, 16, 34, { rx: 4, fill: p.accent });
  s += path("M 300 452 L 326 552", { stroke: darken(col, 0.55), strokeWidth: 4, strokeLinecap: "round" });
  s += path("M 500 452 L 474 552", { stroke: darken(col, 0.55), strokeWidth: 4, strokeLinecap: "round" });
  s += rect(452, 230, 46, 18, { rx: 4, fill: p.accent, opacity: 0.9 });
  return s;
}

const DENIM_JACKET = "M 350 152 L 450 152 L 552 182 L 650 520 L 596 548 L 556 320 L 560 614 L 240 614 L 244 320 L 204 548 L 150 520 L 248 182 Z";

export function denimjacket(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const thread = "#f59e0b";
  let s = shadow(c, 400, 640, 250, 14, 0.16);
  s += path(DENIM_JACKET, { fill: col });
  s += path(DENIM_JACKET, { fill: twill(c, col) });
  s += ellipse(320, 430, 46, 120, { fill: "#ffffff", opacity: 0.12, filter: c.blur(14) });
  s += ellipse(480, 430, 46, 120, { fill: "#ffffff", opacity: 0.12, filter: c.blur(14) });
  s += volume(c, DENIM_JACKET);
  const clip = c.clip(path(DENIM_JACKET));
  s += g(rect(230, 578, 340, 40, { fill: darken(col, 0.12) }), { clipPath: clip });
  s += stitch("M 242 586 L 558 586", thread);
  s += poly([[650, 520], [596, 548], [586, 512], [640, 484]], { fill: darken(col, 0.1) });
  s += poly([[150, 520], [204, 548], [214, 512], [160, 484]], { fill: darken(col, 0.1) });
  s += stitch("M 262 240 Q 400 256 538 240", thread);
  s += path("M 398 216 L 328 150 L 372 136 L 404 186 Z", { fill: lighten(col, 0.08), stroke: darken(col, 0.3), strokeWidth: 1.5 });
  s += path("M 402 216 L 472 150 L 428 136 L 396 186 Z", { fill: lighten(col, 0.08), stroke: darken(col, 0.3), strokeWidth: 1.5 });
  s += line(400, 214, 400, 612, { stroke: darken(col, 0.35), strokeWidth: 2 });
  s += stitch("M 410 216 L 410 578", thread, 1.4);
  for (const y of [246, 316, 386, 456, 526]) s += circle(400, y, 7.5, { fill: "#b45309", stroke: "#78350f", strokeWidth: 2 });
  const pocket = (x: number) =>
    path(`M ${x} 272 L ${x + 70} 272 L ${x + 70} 340 L ${x + 35} 352 L ${x} 340 Z`, { fill: "none", stroke: darken(col, 0.3), strokeWidth: 1.6 }) +
    path(`M ${x - 4} 262 L ${x + 74} 262 L ${x + 74} 290 L ${x + 35} 300 L ${x - 4} 290 Z`, { fill: col, stroke: darken(col, 0.3), strokeWidth: 1.6 }) +
    stitch(`M ${x} 268 L ${x + 70} 268`, thread, 1.3) +
    circle(x + 35, 288, 5.5, { fill: "#b45309", stroke: "#78350f", strokeWidth: 1.5 });
  s += pocket(296) + pocket(434);
  s += stitch("M 331 352 L 326 578", thread, 1.4) + stitch("M 469 352 L 474 578", thread, 1.4);
  return s;
}

// ---------------------------------------------------------------- bottoms

const JEANS_MEN = "M 285 150 L 515 150 L 528 330 L 542 692 L 428 692 L 404 348 L 396 348 L 372 692 L 258 692 L 272 330 Z";
const JEANS_WOMEN = "M 292 140 L 508 140 L 524 330 L 534 692 L 424 692 L 403 352 L 397 352 L 376 692 L 266 692 L 276 330 Z";

export function jeans(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const women = p.style === "women";
  const d = women ? JEANS_WOMEN : JEANS_MEN;
  const top = women ? 140 : 150;
  const thread = "#d97706";
  let s = shadow(c, 400, 704, 200, 12, 0.16);
  s += path(d, { fill: col });
  s += path(d, { fill: twill(c, col) });
  s += ellipse(330, 440, 38, 120, { fill: "#ffffff", opacity: women ? 0.2 : 0.12, filter: c.blur(16) });
  s += ellipse(470, 440, 38, 120, { fill: "#ffffff", opacity: women ? 0.2 : 0.12, filter: c.blur(16) });
  s += volume(c, d);
  const clip = c.clip(path(d));
  s += g(rect(250, top, 300, 32, { fill: darken(col, 0.14) }) + rect(250, 662, 300, 30, { fill: lighten(col, 0.06) }), { clipPath: clip });
  s += stitch(`M ${women ? 296 : 288} ${top + 26} L ${women ? 504 : 512} ${top + 26}`, thread, 1.4);
  for (const x of women ? [306, 362, 438, 494] : [298, 358, 442, 502]) {
    s += rect(x - 5, top - 4, 10, 38, { rx: 3, fill: col, stroke: darken(col, 0.3), strokeWidth: 1.2 });
  }
  s += circle(400, top + 15, 8, { fill: "#b45309", stroke: "#78350f", strokeWidth: 2 });
  s += path(`M 400 ${top + 32} C 402 ${top + 100} 398 ${top + 150} 372 ${top + 162}`, { fill: "none", stroke: darken(col, 0.35), strokeWidth: 2.2 });
  s += stitch(`M 414 ${top + 32} C 416 ${top + 104} 410 ${top + 156} 382 ${top + 172}`, thread, 1.3);
  s += path(`M ${women ? 298 : 292} ${top + 32} C 318 ${top + 86} 344 ${top + 100} 366 ${top + 104}`, { fill: "none", stroke: darken(col, 0.35), strokeWidth: 2.5 });
  s += path(`M ${women ? 502 : 508} ${top + 32} C 482 ${top + 86} 456 ${top + 100} 434 ${top + 104}`, { fill: "none", stroke: darken(col, 0.35), strokeWidth: 2.5 });
  s += stitch(`M 440 ${top + 42} L 474 ${top + 42} L 474 ${top + 70} L 440 ${top + 70}`, thread, 1.3);
  for (let i = 0; i < 3; i++) {
    s += path(`M ${360 - i * 6} ${top + 170 + i * 12} q 20 6 34 -2`, { fill: "none", stroke: "#ffffff", strokeWidth: 2, opacity: 0.35 });
    s += path(`M ${440 + i * 6} ${top + 170 + i * 12} q -20 6 -34 -2`, { fill: "none", stroke: "#ffffff", strokeWidth: 2, opacity: 0.35 });
  }
  s += line(400, women ? 352 : 348, women ? 376 : 372, 692, { stroke: darken(col, 0.35), strokeWidth: 1.6 });
  s += line(400, women ? 352 : 348, women ? 424 : 428, 692, { stroke: darken(col, 0.35), strokeWidth: 1.6 });
  return s;
}

const JOGGERS = "M 285 150 L 515 150 L 532 330 L 515 640 L 435 640 L 405 345 L 395 345 L 365 640 L 285 640 L 268 330 Z";
const LEGGINGS = "M 300 140 L 500 140 L 514 330 L 492 700 L 424 700 L 403 350 L 397 350 L 376 700 L 308 700 L 286 330 Z";

export function joggers(c: Ctx, p: DrawParams): string {
  const col = p.color;
  let s = shadow(c, 400, 652, 190, 12, 0.16);
  s += path(JOGGERS, { fill: col });
  s += volume(c, JOGGERS);
  const rib = c.pattern(7, 7, rect(0, 0, 7, 7, { fill: darken(col, 0.18) }) + line(3.5, 0, 3.5, 7, { stroke: darken(col, 0.35), strokeWidth: 1.4 }));
  s += rect(285, 150, 230, 38, { fill: rib });
  s += rect(285, 608, 80, 32, { rx: 4, fill: rib }) + rect(435, 608, 80, 32, { rx: 4, fill: rib });
  s += path("M 392 188 C 380 220 372 244 378 270", { fill: "none", stroke: "#f8fafc", strokeWidth: 4, strokeLinecap: "round" });
  s += path("M 408 188 C 420 220 428 244 422 270", { fill: "none", stroke: "#f8fafc", strokeWidth: 4, strokeLinecap: "round" });
  s += path("M 280 192 L 274 330 L 292 606", { fill: "none", stroke: p.accent, strokeWidth: 7 });
  s += path("M 293 192 L 287 330 L 304 606", { fill: "none", stroke: lighten(p.accent, 0.3), strokeWidth: 2.5, opacity: 0.9 });
  s += path("M 520 192 L 526 330 L 508 606", { fill: "none", stroke: p.accent, strokeWidth: 7 });
  s += path("M 507 192 L 513 330 L 496 606", { fill: "none", stroke: lighten(p.accent, 0.3), strokeWidth: 2.5, opacity: 0.9 });
  s += path("M 304 214 L 322 296", { stroke: darken(col, 0.5), strokeWidth: 3.5, strokeLinecap: "round" });
  s += path("M 496 214 L 478 296", { stroke: darken(col, 0.5), strokeWidth: 3.5, strokeLinecap: "round" });
  s += rect(319, 290, 6, 10, { rx: 2, fill: metal(c, "#9ca3af") }) + rect(475, 290, 6, 10, { rx: 2, fill: metal(c, "#9ca3af") });
  return s;
}

export function leggings(c: Ctx, p: DrawParams): string {
  const col = p.color;
  let s = shadow(c, 400, 712, 170, 12, 0.16);
  s += path(LEGGINGS, { fill: c.lin([[lighten(col, 0.1), 0], [col, 0.5], [darken(col, 0.15), 1]]) });
  s += volume(c, LEGGINGS, 1.3);
  const clip = c.clip(path(LEGGINGS));
  s += g(rect(280, 140, 240, 74, { fill: darken(col, 0.12) }), { clipPath: clip });
  s += path("M 318 214 Q 400 256 482 214", { fill: "none", stroke: lighten(col, 0.3), strokeWidth: 2, opacity: 0.55 });
  s += path("M 330 260 C 318 400 330 560 338 700", { fill: "none", stroke: lighten(col, 0.35), strokeWidth: 2, opacity: 0.35 });
  s += path("M 470 260 C 482 400 470 560 462 700", { fill: "none", stroke: lighten(col, 0.35), strokeWidth: 2, opacity: 0.35 });
  s += path("M 318 300 C 314 380 320 460 330 540", { fill: "none", stroke: "#ffffff", strokeWidth: 12, strokeLinecap: "round", opacity: 0.1 });
  s += rect(452, 160, 34, 40, { rx: 6, fill: "none", stroke: lighten(col, 0.3), strokeWidth: 1.6, opacity: 0.6 });
  s += rect(386, 150, 28, 8, { rx: 4, fill: p.accent, opacity: 0.9 });
  return s;
}

// ---------------------------------------------------------------- shoes & accessories

export function sneaker(c: Ctx, p: DrawParams): string {
  const col = p.color;
  if (p.style === "canvas") {
    let s = shadow(c, 418, 588, 290, 14);
    const upper = "M 158 522 C 148 474 162 428 204 406 L 306 398 C 344 404 366 384 386 362 L 474 334 C 530 350 604 420 642 468 Q 684 490 690 522 Z";
    s += path(upper, { fill: col, stroke: darken(col, 0.12), strokeWidth: 2 });
    s += path(upper, { fill: c.pattern(5, 5, line(0, 0, 5, 0, { stroke: darken(col, 0.08), strokeWidth: 1, opacity: 0.6 })) });
    s += path("M 600 452 Q 676 466 692 522 L 598 522 Q 606 486 600 452 Z", { fill: "#f1f5f9", stroke: "#e2e8f0", strokeWidth: 2 });
    s += path("M 140 520 L 690 520 Q 712 540 688 566 L 158 566 Q 128 548 140 520 Z", { fill: "#f8fafc", stroke: "#e2e8f0", strokeWidth: 2 });
    s += line(148, 540, 696, 540, { stroke: p.accent, strokeWidth: 5 });
    s += path("M 160 470 L 178 468 L 180 520 L 162 520 Z", { fill: p.accent });
    const eyelets: Array<[number, number]> = [[396, 368], [424, 358], [452, 350], [480, 344]];
    eyelets.forEach(([x, y]) => {
      s += line(x - 16, y + 8, x + 14, y - 8, { stroke: "#ffffff", strokeWidth: 7, strokeLinecap: "round" });
      s += circle(x - 14, y + 10, 5, { fill: metal(c, "#9ca3af") });
    });
    s += path("M 474 334 C 470 316 496 310 510 324", { fill: "none", stroke: "#ffffff", strokeWidth: 6, strokeLinecap: "round" });
    return s;
  }
  let s = shadow(c, 414, 598, 290, 14);
  const upper = "M 146 504 C 136 440 152 380 196 350 L 248 334 C 280 362 330 372 362 360 L 432 300 C 452 292 472 298 484 314 C 544 380 612 418 664 444 C 694 460 698 492 686 506 C 610 516 300 516 146 504 Z";
  s += path(upper, { fill: c.lin([[lighten(col, 0.2), 0], [col, 0.5], [darken(col, 0.2), 1]]) });
  s += path(upper, { fill: c.pattern(9, 9, circle(4.5, 4.5, 1.6, { fill: darken(col, 0.3), opacity: 0.6 })) });
  s += path("M 146 504 C 136 440 152 380 196 350 L 222 344 C 206 400 206 460 216 508 Z", { fill: darken(col, 0.25) });
  s += path("M 300 474 C 380 432 470 410 606 440 C 526 474 424 494 300 504 Z", { fill: p.accent, opacity: 0.95 });
  s += path("M 610 436 C 650 450 690 470 690 500 L 640 506 C 640 480 630 460 610 436 Z", { fill: darken(col, 0.2), opacity: 0.7 });
  s += path("M 196 350 C 210 330 236 328 248 334 C 230 346 214 354 196 350 Z", { fill: darken(col, 0.45) });
  s += path("M 186 352 L 176 316 L 198 312 L 206 348 Z", { fill: p.accent });
  s += path("M 432 300 C 440 268 470 262 490 282 L 484 314 Z", { fill: lighten(col, 0.12) });
  const eyelets: Array<[number, number]> = [[370, 352], [396, 340], [422, 328], [448, 320], [472, 316]];
  eyelets.forEach(([x, y]) => (s += line(x - 15, y + 7, x + 15, y - 7, { stroke: "#f8fafc", strokeWidth: 7, strokeLinecap: "round" })));
  s += path("M 132 520 C 128 560 162 580 222 580 L 612 580 C 676 580 700 556 694 522 L 688 500 C 610 512 300 514 140 498 Z", {
    fill: c.lin([["#ffffff", 0], ["#e2e8f0", 1]]),
    stroke: "#cbd5e1",
    strokeWidth: 2,
  });
  s += path("M 150 534 C 300 546 520 546 684 524", { fill: "none", stroke: p.accent, strokeWidth: 5, strokeLinecap: "round" });
  s += path("M 134 552 C 140 574 172 584 222 584 L 612 584 C 668 584 694 568 698 544 L 698 556 C 692 584 662 596 612 596 L 222 596 C 160 596 130 582 134 552 Z", { fill: "#1f2937" });
  return s;
}

export function wallet(c: Ctx, p: DrawParams): string {
  const col = p.color;
  let s = shadow(c, 400, 548, 200, 14);
  s += rect(220, 282, 360, 250, { rx: 26, fill: darken(col, 0.15) });
  s += rect(262, 234, 214, 136, { rx: 12, fill: c.lin([[lighten(p.accent, 0.2), 0], [p.accent, 0.6], [darken(p.accent, 0.3), 1]], 0, 0, 1, 1) });
  s += rect(290, 262, 36, 28, { rx: 5, fill: "#fcd34d" });
  s += rect(290, 306, 120, 6, { rx: 3, fill: "#ffffff", opacity: 0.6 });
  s += rect(220, 324, 360, 208, { rx: 24, fill: c.lin([[lighten(col, 0.18), 0], [col, 0.5], [darken(col, 0.2), 1]], 0, 0, 1, 1) });
  s += rect(220, 324, 34, 208, { rx: 17, fill: darken(col, 0.18), opacity: 0.6 });
  s += rect(236, 338, 328, 180, { rx: 14, fill: "none", stroke: lighten(col, 0.42), strokeWidth: 2.2, strokeDasharray: "7 5" });
  s += text(520, 496, p.brand.toUpperCase(), { size: 15, weight: 800, fill: darken(col, 0.35), ls: 3, opacity: 0.8 });
  s += path("M 280 360 C 330 350 420 350 520 362", { fill: "none", stroke: "#ffffff", strokeWidth: 8, strokeLinecap: "round", opacity: 0.12 });
  return s;
}

export function sunglasses(c: Ctx, p: DrawParams): string {
  const lensCol = p.color;
  const frame = p.accent;
  const left = "M 210 350 C 206 318 248 302 318 306 C 368 309 384 330 382 360 C 378 420 344 468 292 468 C 238 468 214 420 210 350 Z";
  const right = "M 590 350 C 594 318 552 302 482 306 C 432 309 416 330 418 360 C 422 420 456 468 508 468 C 562 468 586 420 590 350 Z";
  const lensFill = c.lin([[darken(lensCol, 0.45), 0], [lensCol, 0.55], [lighten(lensCol, 0.45), 1]]);
  let s = shadow(c, 400, 540, 220, 12, 0.14);
  s += path("M 212 340 L 160 326 Q 130 322 118 352", { fill: "none", stroke: frame, strokeWidth: 7, strokeLinecap: "round" });
  s += path("M 588 340 L 640 326 Q 670 322 682 352", { fill: "none", stroke: frame, strokeWidth: 7, strokeLinecap: "round" });
  s += path(left, { fill: lensFill, opacity: 0.94 }) + path(right, { fill: lensFill, opacity: 0.94 });
  s += path(left, { fill: "none", stroke: frame, strokeWidth: 6 }) + path(right, { fill: "none", stroke: frame, strokeWidth: 6 });
  s += path("M 382 334 Q 400 316 418 334", { fill: "none", stroke: frame, strokeWidth: 6, strokeLinecap: "round" });
  s += path("M 318 308 Q 400 290 482 308", { fill: "none", stroke: frame, strokeWidth: 5, strokeLinecap: "round" });
  s += path("M 238 344 Q 256 322 300 318", { fill: "none", stroke: "#ffffff", strokeWidth: 7, strokeLinecap: "round", opacity: 0.45 });
  s += path("M 446 344 Q 464 322 508 318", { fill: "none", stroke: "#ffffff", strokeWidth: 7, strokeLinecap: "round", opacity: 0.45 });
  s += ellipse(372, 394, 7, 12, { fill: "#ffffff", opacity: 0.55, stroke: frame, strokeWidth: 1.5 });
  s += ellipse(428, 394, 7, 12, { fill: "#ffffff", opacity: 0.55, stroke: frame, strokeWidth: 1.5 });
  return s;
}

export const clothingDrawers = { tshirt, shirt, top, dress, hoodie, puffer, denimjacket, jeans, joggers, leggings, sneaker, wallet, sunglasses };
