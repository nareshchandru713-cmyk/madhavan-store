import {
  Ctx, DrawParams, body, circle, darken, ellipse, g, lighten, line, metal, path, poly, rect, shadow, text,
} from "./core";

function lens(c: Ctx, cx: number, cy: number, r: number, ring = "#9ca3af"): string {
  return (
    circle(cx, cy, r + 6, { fill: "#0b0f19", stroke: ring, strokeWidth: 2.5 }) +
    circle(cx, cy, r * 0.74, { fill: c.rad([["#4b5b94", 0], ["#111a3a", 0.6], ["#020617", 1]], 0.4, 0.35, 0.75) }) +
    circle(cx - r * 0.26, cy - r * 0.3, r * 0.17, { fill: "#ffffff", opacity: 0.6 }) +
    circle(cx + r * 0.2, cy + r * 0.25, r * 0.08, { fill: "#93c5fd", opacity: 0.5 })
  );
}

function wallpaper(c: Ctx, x: number, y: number, w: number, h: number, rx: number, col: string, acc: string): string {
  const clip = c.clip(rect(x, y, w, h, { rx }));
  const inner =
    rect(x, y, w, h, { fill: c.lin([[lighten(acc, 0.15), 0], [col, 0.55], [darken(col, 0.55), 1]], 0, 0, 0.6, 1) }) +
    circle(x + w * 0.85, y + h * 0.2, w * 0.45, { fill: lighten(acc, 0.35), opacity: 0.35 }) +
    path(`M ${x} ${y + h * 0.62} C ${x + w * 0.3} ${y + h * 0.5}, ${x + w * 0.6} ${y + h * 0.78}, ${x + w} ${y + h * 0.6} L ${x + w} ${y + h} L ${x} ${y + h} Z`, {
      fill: lighten(acc, 0.2),
      opacity: 0.35,
    }) +
    path(`M ${x} ${y + h * 0.75} C ${x + w * 0.35} ${y + h * 0.66}, ${x + w * 0.65} ${y + h * 0.9}, ${x + w} ${y + h * 0.74} L ${x + w} ${y + h} L ${x} ${y + h} Z`, {
      fill: darken(col, 0.35),
      opacity: 0.55,
    });
  return g(inner, { clipPath: clip });
}

export function phone(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const acc = p.accent;
  const pro = p.style !== "lite";
  let s = shadow(c, 405, 688, 235, 18);

  // back of the phone
  const bx = 400, by = 150, bw = 240, bh = 480;
  const backClip = c.clip(rect(bx, by, bw, bh, { rx: 44 }));
  s += rect(bx, by, bw, bh, { rx: 44, fill: c.lin([[lighten(col, 0.28), 0], [col, 0.45], [darken(col, 0.28), 1]], 0, 0, 1, 1) });
  s += g(path(`M ${bx + 40} ${by} L ${bx + 130} ${by} L ${bx + 20} ${by + bh} L ${bx - 70} ${by + bh} Z`, { fill: "#ffffff", opacity: 0.12 }), { clipPath: backClip });
  s += rect(bx + 1.5, by + 1.5, bw - 3, bh - 3, { rx: 43, fill: "none", stroke: lighten(col, 0.5), strokeOpacity: 0.55, strokeWidth: 3 });
  const ix = bx + 24, iy = by + 26;
  s += rect(ix, iy, 126, pro ? 152 : 126, {
    rx: 34,
    fill: c.lin([[darken(col, 0.12), 0], [darken(col, 0.42), 1]], 0, 0, 1, 1),
    stroke: lighten(col, 0.25),
    strokeOpacity: 0.6,
    strokeWidth: 2,
  });
  if (pro) {
    s += lens(c, ix + 40, iy + 42, 24) + lens(c, ix + 40, iy + 110, 24) + lens(c, ix + 94, iy + 42, 13);
    s += circle(ix + 94, iy + 92, 8, { fill: "#fef9c3", stroke: "#a3a3a3", strokeWidth: 1.5 });
  } else {
    s += lens(c, ix + 40, iy + 42, 24) + lens(c, ix + 92, iy + 88, 15);
    s += circle(ix + 94, iy + 36, 7, { fill: "#fef9c3", stroke: "#a3a3a3", strokeWidth: 1.5 });
  }
  s += text(bx + bw / 2, by + bh - 42, p.brand.toUpperCase(), { size: 18, weight: 700, fill: lighten(col, 0.65), ls: 5, opacity: 0.9 });

  // front of the phone
  const fx = 170, fy = 190, fw = 240, fh = 480;
  s += rect(fx + fw - 2, fy + 110, 6, 58, { rx: 3, fill: "#475569" });
  s += rect(fx + fw - 2, fy + 180, 6, 34, { rx: 3, fill: "#475569" });
  s += rect(fx, fy, fw, fh, { rx: 44, fill: "#0b1120", stroke: "#334155", strokeWidth: 3 });
  s += wallpaper(c, fx + 10, fy + 10, fw - 20, fh - 20, 36, col, acc);
  s += circle(fx + fw / 2, fy + 32, 7, { fill: "#020617" });
  s += text(fx + fw / 2, fy + 148, "10:24", { size: 60, weight: 500, fill: "#ffffff" });
  s += text(fx + fw / 2, fy + 178, "Tuesday, 24 November", { size: 14, weight: 500, fill: "#ffffff", opacity: 0.88 });
  for (let i = 0; i < 4; i++) {
    s += rect(fx + 30 + i * 48, fy + fh - 76, 36, 36, { rx: 11, fill: "#ffffff", opacity: 0.24 });
  }
  return s;
}

export function laptop(c: Ctx, p: DrawParams): string {
  const gaming = p.style === "gaming";
  const shell = gaming ? "#1f2937" : p.color;
  let s = shadow(c, 400, 598, 340, 16);
  // lid
  s += rect(150, 205, 500, 330, { rx: 18, fill: gaming ? c.lin([["#374151", 0], ["#111827", 1]]) : "#1f2937" });
  s += wallpaper(c, 166, 221, 468, 292, 6, gaming ? "#7f1d1d" : darken(p.accent, 0.25), p.accent);
  s += circle(400, 213, 3, { fill: "#64748b" });
  s += text(400, 530, p.brand.toUpperCase(), { size: 11, weight: 700, fill: "#94a3b8", ls: 3 });
  if (gaming) {
    // gaming HUD hint on screen
    s += path("M 220 470 L 300 440 L 360 455 L 430 400 L 500 420 L 580 370", { fill: "none", stroke: "#f87171", strokeWidth: 4, strokeLinecap: "round", opacity: 0.9 });
    s += text(400, 330, "FORGE", { size: 54, weight: 800, fill: "#ffffff", ls: 10, opacity: 0.92 });
  }
  // hinge + base
  s += rect(160, 533, 480, 6, { fill: "#000000", opacity: 0.35 });
  s += path("M 112 539 L 688 539 L 732 568 Q 736 582 720 582 L 80 582 Q 64 582 68 568 Z", {
    fill: gaming ? c.lin([["#4b5563", 0], ["#111827", 1]]) : c.lin([[lighten(shell, 0.45), 0], [shell, 0.55], [darken(shell, 0.2), 1]]),
  });
  s += rect(350, 539, 100, 9, { rx: 4.5, fill: darken(shell, 0.25), opacity: 0.8 });
  if (gaming) {
    s += rect(120, 570, 560, 4, { rx: 2, fill: c.lin([["#ef4444", 0], ["#f59e0b", 0.33], ["#22d3ee", 0.66], ["#a855f7", 1]], 0, 0, 1, 0) });
  }
  return s;
}

export function headphones(c: Ctx, p: DrawParams): string {
  const col = p.color;
  const band = c.lin([[lighten(col, 0.25), 0], [col, 0.6], [darken(col, 0.2), 1]]);
  let s = shadow(c, 400, 660, 240, 18);
  s += path("M 252 430 C 250 150, 550 150, 548 430", { fill: "none", stroke: band, strokeWidth: 40, strokeLinecap: "round" });
  s += path("M 268 400 C 270 196, 530 196, 532 400", { fill: "none", stroke: darken(col, 0.35), strokeWidth: 12, strokeLinecap: "round", opacity: 0.8 });
  s += path("M 262 300 C 290 190, 510 190, 538 300", { fill: "none", stroke: lighten(col, 0.45), strokeWidth: 5, strokeLinecap: "round", opacity: 0.55 });
  for (const x of [252, 548]) {
    s += rect(x - 18, 392, 36, 90, { rx: 12, fill: metal(c, "#9ca3af", true) });
  }
  const cup = (cx: number, dir: 1 | -1) => {
    let out = "";
    // cushion on the inner side
    out += rect(cx + dir * 38 - 22, 430, 44, 210, { rx: 22, fill: darken(col, 0.45) });
    out += ellipse(cx, 535, 82, 112, { fill: c.lin([[lighten(col, 0.15), 0], [darken(col, 0.3), 1]], 0, 0, 1, 1) });
    out += ellipse(cx - dir * 6, 535, 62, 90, { fill: c.lin([[lighten(col, 0.3), 0], [col, 1]], 0, 0, 1, 1) });
    out += ellipse(cx - dir * 6, 535, 62, 90, { fill: "none", stroke: p.accent, strokeWidth: 3, opacity: 0.85 });
    out += ellipse(cx - dir * 22, 490, 14, 28, { fill: "#ffffff", opacity: 0.18 });
    return out;
  };
  s += cup(252, 1) + cup(548, -1);
  s += text(242, 545, p.brand.toUpperCase(), { size: 13, weight: 700, fill: lighten(col, 0.7), ls: 2, opacity: 0.9 });
  return s;
}

export function earbuds(c: Ctx, p: DrawParams): string {
  const col = p.color;
  let s = shadow(c, 400, 600, 175, 16);
  s += rect(260, 380, 280, 205, { rx: 96, fill: c.lin([[lighten(col, 0.3), 0], [col, 0.5], [darken(col, 0.14), 1]], 0, 0, 0.4, 1) });
  s += path("M 278 452 Q 400 466 522 452", { fill: "none", stroke: darken(col, 0.22), strokeWidth: 3 });
  s += circle(400, 520, 6, { fill: p.accent });
  s += circle(400, 520, 14, { fill: p.accent, opacity: 0.25 });
  s += text(400, 556, p.brand.toUpperCase(), { size: 14, weight: 700, fill: darken(col, 0.35), ls: 4, opacity: 0.8 });
  s += ellipse(330, 410, 40, 12, { fill: "#ffffff", opacity: 0.45 });
  const bud = (tx: number, ty: number, rot: number, flip: boolean) =>
    g(
      rect(-16, 10, 32, 120, { rx: 16, fill: c.lin([[lighten(col, 0.25), 0], [darken(col, 0.12), 1]], 0, 0, 1, 0) }) +
        circle(0, 0, 46, { fill: c.lin([[lighten(col, 0.3), 0], [darken(col, 0.12), 1]], 0, 0, 1, 1) }) +
        ellipse(-34, -6, 22, 28, { fill: darken(col, 0.3) }) +
        circle(10, -10, 9, { fill: p.accent, opacity: 0.85 }) +
        circle(0, 118, 5, { fill: "#94a3b8" }),
      { transform: `translate(${tx} ${ty}) rotate(${rot})${flip ? " scale(-1 1)" : ""}` },
    );
  s += bud(250, 255, -16, false) + bud(552, 248, 16, true);
  return s;
}

export function speaker(c: Ctx, p: DrawParams): string {
  const col = p.color;
  if (p.style === "party") {
    let s = shadow(c, 400, 672, 170, 16);
    s += rect(330, 104, 140, 50, { rx: 25, fill: "none", stroke: "#374151", strokeWidth: 16 });
    s += rect(265, 135, 270, 525, { rx: 30, fill: c.lin([["#374151", 0], ["#111827", 0.6], ["#030712", 1]], 0, 0, 1, 1) });
    for (let i = 0; i < 5; i++) s += circle(330 + i * 35, 178, 8, { fill: i === 2 ? p.accent : "#4b5563" });
    const ring = c.lin([[p.accent, 0], ["#22d3ee", 0.35], ["#f472b6", 0.7], ["#facc15", 1]], 0, 0, 1, 1);
    const woofer = (cy: number, r: number) =>
      circle(400, cy, r + 14, { fill: "none", stroke: ring, strokeWidth: 10, filter: c.blur(6), opacity: 0.9 }) +
      circle(400, cy, r + 10, { fill: "none", stroke: ring, strokeWidth: 5 }) +
      circle(400, cy, r, { fill: "#0b0f19", stroke: "#4b5563", strokeWidth: 5 }) +
      circle(400, cy, r * 0.78, { fill: c.rad([["#4b5563", 0], ["#1f2937", 0.6], ["#030712", 1]]) }) +
      circle(400, cy, r * 0.28, { fill: c.rad([["#6b7280", 0], ["#111827", 1]], 0.4, 0.35) });
    s += woofer(268, 52) + woofer(478, 108);
    s += text(400, 628, p.brand.toUpperCase(), { size: 16, weight: 800, fill: "#e5e7eb", ls: 5 });
    return s;
  }
  let s = shadow(c, 400, 590, 270, 18);
  const fabric = c.pattern(10, 10, circle(5, 5, 2.1, { fill: darken(col, 0.35), opacity: 0.55 }));
  s += rect(160, 330, 480, 220, { rx: 110, fill: body(c, col, false) });
  s += rect(160, 330, 480, 220, { rx: 110, fill: fabric });
  s += path("M 270 330 L 270 550 A 110 110 0 0 1 270 330 Z", { fill: c.lin([[darken(col, 0.25), 0], [darken(col, 0.5), 1]]) });
  s += path("M 530 330 A 110 110 0 0 1 530 550 Z", { fill: c.lin([[darken(col, 0.25), 0], [darken(col, 0.5), 1]]) });
  s += ellipse(400, 362, 210, 16, { fill: "#ffffff", opacity: 0.18 });
  s += rect(352, 424, 96, 32, { rx: 16, fill: darken(col, 0.55) });
  s += text(400, 446, p.brand.toUpperCase(), { size: 13, weight: 800, fill: "#ffffff", ls: 2 });
  s += path("M 628 400 C 690 405, 690 470, 628 478", { fill: "none", stroke: darken(col, 0.55), strokeWidth: 12, strokeLinecap: "round" });
  for (let i = 0; i < 3; i++) s += circle(355 + i * 45, 338, 7, { fill: i === 1 ? p.accent : darken(col, 0.45) });
  return s;
}

export function watch(c: Ctx, p: DrawParams): string {
  const strap = p.color;
  const round = p.style === "round";
  let s = shadow(c, 400, 708, 120, 14);
  const strapFill = round
    ? c.pattern(8, 8, rect(0, 0, 8, 8, { fill: lighten(strap, 0.05) }) + circle(4, 4, 1.6, { fill: darken(strap, 0.3) }))
    : c.lin([[darken(strap, 0.15), 0], [lighten(strap, 0.12), 0.5], [darken(strap, 0.15), 1]], 0, 0, 1, 0);
  s += rect(335, 100, 130, 200, { rx: 22, fill: strapFill });
  s += rect(335, 520, 130, 185, { rx: 22, fill: strapFill });
  if (!round) for (let i = 0; i < 4; i++) s += circle(400, 575 + i * 30, 5, { fill: darken(strap, 0.45) });
  if (round) {
    s += circle(400, 410, 148, { fill: metal(c, "#9ca3af") });
    s += circle(400, 410, 132, { fill: "#111827" });
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r1 = i % 5 === 0 ? 108 : 116;
      s += line(400 + Math.sin(a) * r1, 410 - Math.cos(a) * r1, 400 + Math.sin(a) * 124, 410 - Math.cos(a) * 124, {
        stroke: i % 5 === 0 ? "#f8fafc" : "#64748b",
        strokeWidth: i % 5 === 0 ? 4 : 1.6,
      });
    }
    s += circle(400, 410, 104, { fill: c.rad([["#1e293b", 0], ["#020617", 1]]) });
    s += circle(400, 470, 22, { fill: "none", stroke: p.accent, strokeWidth: 4 });
    s += circle(355, 410, 18, { fill: "none", stroke: "#64748b", strokeWidth: 3 });
    s += text(400, 370, p.brand.toUpperCase(), { size: 12, weight: 700, fill: "#e2e8f0", ls: 3 });
    const hand = (deg: number, len: number, w: number, color: string) => {
      const a = (deg * Math.PI) / 180;
      return line(400, 410, 400 + Math.sin(a) * len, 410 - Math.cos(a) * len, { stroke: color, strokeWidth: w, strokeLinecap: "round" });
    };
    s += hand(305, 58, 8, "#f8fafc") + hand(60, 86, 6, "#f8fafc") + hand(170, 92, 2.5, p.accent);
    s += circle(400, 410, 7, { fill: p.accent });
    s += rect(546, 380, 18, 40, { rx: 6, fill: metal(c, "#9ca3af", true) });
    s += rect(540, 440, 14, 28, { rx: 5, fill: metal(c, "#9ca3af", true) });
  } else {
    s += rect(285, 255, 230, 310, { rx: 64, fill: metal(c, "#94a3b8") });
    s += rect(300, 270, 200, 280, { rx: 52, fill: "#05070c" });
    s += text(400, 345, "TUE 24", { size: 18, weight: 700, fill: p.accent, ls: 2 });
    s += text(400, 418, "10:09", { size: 66, weight: 600, fill: "#ffffff" });
    const ringArc = (r: number, color: string, frac: number) =>
      circle(400, 488, r, {
        fill: "none",
        stroke: color,
        strokeWidth: 7,
        strokeLinecap: "round",
        strokeDasharray: `${(2 * Math.PI * r * frac).toFixed(1)} 999`,
        transform: "rotate(-90 400 488)",
      });
    s += ringArc(34, "#f43f5e", 0.78) + ringArc(24, "#84cc16", 0.6) + ringArc(14, "#22d3ee", 0.85);
    s += rect(512, 345, 16, 50, { rx: 6, fill: metal(c, "#94a3b8", true) });
    s += rect(514, 410, 10, 46, { rx: 4, fill: "#64748b" });
  }
  return s;
}

function keyboardKeys(c: Ctx, x: number, y: number, w: number, h: number, cap: string, accent: string, slim: boolean): string {
  const rows: number[][] = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
    [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
    [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
    [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
  ];
  const unit = w / 15;
  const rh = h / rows.length;
  const capFill = c.lin([[lighten(cap, 0.25), 0], [cap, 1]]);
  let s = "";
  rows.forEach((row, ri) => {
    let cx = x;
    row.forEach((size, ki) => {
      const kw = size * unit;
      const isAccent = (ri === 0 && ki === 0) || (ri === 3 && ki === row.length - 1) || (ri === 5 && ki === 3 && !slim);
      const fill = isAccent ? accent : capFill;
      const inset = slim ? 2.5 : 3;
      s += rect(cx + inset, y + ri * rh + inset, kw - inset * 2, rh - inset * 2, { rx: slim ? 4 : 6, fill: isAccent ? darken(accent, 0.15) : darken(cap, 0.18) });
      s += rect(cx + inset + 2, y + ri * rh + inset + 1, kw - inset * 2 - 4, rh - inset * 2 - (slim ? 3 : 6), { rx: slim ? 3 : 5, fill });
      cx += kw;
    });
  });
  return s;
}

export function keyboard(c: Ctx, p: DrawParams): string {
  const slim = p.style === "slim";
  const board = p.color;
  const cap = slim ? lighten(board, 0.35) : p.style === "light" ? "#f1f5f9" : "#e5e7eb";
  let s = shadow(c, 400, 560, 330, 16);
  if (!slim) {
    s += rect(96, 285, 608, 262, { rx: 26, fill: "none", stroke: c.lin([["#f472b6", 0], ["#60a5fa", 0.5], ["#34d399", 1]], 0, 0, 1, 0), strokeWidth: 14, filter: c.blur(10), opacity: 0.75 });
  }
  s += rect(90, 275, 620, slim ? 250 : 270, { rx: slim ? 18 : 26, fill: c.lin([[lighten(board, 0.12), 0], [darken(board, 0.15), 1]]) });
  s += keyboardKeys(c, 112, 294, 576, slim ? 212 : 232, cap, p.accent, slim);
  return s;
}

export function mouseShape(c: Ctx, p: DrawParams, tx = 0, ty = 0, scale = 1): string {
  const col = p.color;
  const inner =
    path("M 400 220 C 500 220, 530 330, 530 430 C 530 560, 470 640, 400 640 C 330 640, 270 560, 270 430 C 270 330, 300 220, 400 220 Z", {
      fill: c.lin([[lighten(col, 0.3), 0], [col, 0.5], [darken(col, 0.3), 1]], 0, 0, 1, 1),
    }) +
    path("M 400 226 L 400 372", { stroke: darken(col, 0.4), strokeWidth: 3 }) +
    path("M 284 392 Q 400 422 516 392", { fill: "none", stroke: darken(col, 0.35), strokeWidth: 2, opacity: 0.6 }) +
    rect(388, 268, 24, 58, { rx: 12, fill: "#111827" }) +
    rect(396, 276, 8, 42, { rx: 4, fill: p.accent }) +
    path("M 300 300 C 285 360, 285 470, 310 560", { fill: "none", stroke: "#ffffff", strokeWidth: 10, strokeLinecap: "round", opacity: 0.22 }) +
    text(400, 560, p.brand.toUpperCase(), { size: 14, weight: 700, fill: lighten(col, 0.7), ls: 3, opacity: 0.85 });
  return g(inner, { transform: `translate(${tx} ${ty}) scale(${scale})` });
}

export function mouse(c: Ctx, p: DrawParams): string {
  return shadow(c, 400, 652, 140, 16) + mouseShape(c, p);
}

export function combo(c: Ctx, p: DrawParams): string {
  let s = shadow(c, 360, 560, 300, 14);
  s += g(keyboard(c, { ...p, style: "slim" }), { transform: "translate(-10 70) scale(0.82)" });
  s += mouseShape(c, { ...p, color: lighten(p.color, 0.05) }, 470, 260, 0.5);
  return s;
}

export function hub(c: Ctx, p: DrawParams): string {
  const col = p.color;
  let s = shadow(c, 420, 540, 230, 14);
  s += path("M 210 395 C 140 395, 120 330, 175 300 C 215 278, 230 240, 200 205", { fill: "none", stroke: "#374151", strokeWidth: 14, strokeLinecap: "round" });
  s += g(rect(-16, -32, 32, 46, { rx: 8, fill: metal(c, "#9ca3af", true) }) + rect(-9, -48, 18, 18, { rx: 4, fill: "#6b7280" }), { transform: "translate(200 205) rotate(-25)" });
  s += rect(210, 360, 420, 110, { rx: 32, fill: c.lin([[lighten(col, 0.45), 0], [col, 0.6], [darken(col, 0.15), 1]]) });
  s += rect(210, 445, 420, 50, { rx: 22, fill: c.lin([[darken(col, 0.2), 0], [darken(col, 0.45), 1]]) });
  s += rect(210, 360, 420, 110, { rx: 32, fill: "none", stroke: lighten(col, 0.55), strokeOpacity: 0.6, strokeWidth: 2 });
  // ports
  const port = (x: number, w: number, h: number, r = 2) => rect(x, 470 - h / 2, w, h, { rx: r, fill: "#0b0f19" });
  s += port(255, 46, 14) + port(320, 46, 14) + port(385, 60, 16, 3) + port(470, 32, 12, 6) + port(520, 50, 6, 2) + port(585, 30, 5, 2);
  s += circle(600, 395, 5, { fill: p.accent });
  s += text(420, 420, p.brand.toUpperCase(), { size: 20, weight: 800, fill: lighten(col, 0.75), ls: 6 });
  return s;
}

export function powerbank(c: Ctx, p: DrawParams): string {
  const col = p.color;
  if (p.style === "slim") {
    let s = shadow(c, 400, 600, 150, 14);
    s += rect(290, 220, 220, 360, { rx: 38, fill: body(c, col) });
    s += rect(292, 222, 216, 356, { rx: 36, fill: "none", stroke: lighten(col, 0.5), strokeWidth: 3, opacity: 0.7 });
    s += circle(400, 390, 78, { fill: "none", stroke: lighten(col, 0.45), strokeWidth: 7, opacity: 0.8 });
    s += circle(400, 390, 64, { fill: lighten(col, 0.12), opacity: 0.5 });
    s += path("M 405 350 L 380 395 L 402 395 L 393 432 L 423 382 L 400 382 Z", { fill: p.accent });
    for (let i = 0; i < 4; i++) s += circle(370 + i * 20, 530, 5, { fill: i < 3 ? p.accent : darken(col, 0.3) });
    s += text(400, 508, p.brand.toUpperCase(), { size: 15, weight: 800, fill: darken(col, 0.45), ls: 4 });
    return s;
  }
  let s = shadow(c, 400, 640, 160, 15);
  s += rect(280, 170, 240, 455, { rx: 44, fill: body(c, col) });
  s += rect(282, 172, 236, 451, { rx: 42, fill: "none", stroke: lighten(col, 0.35), strokeWidth: 3, opacity: 0.6 });
  s += rect(352, 170, 40, 10, { rx: 3, fill: "#0b0f19" });
  s += rect(408, 170, 24, 10, { rx: 5, fill: "#0b0f19" });
  s += rect(334, 252, 132, 66, { rx: 14, fill: "#05070c", stroke: lighten(col, 0.2), strokeWidth: 2 });
  s += text(400, 298, "100%", { size: 34, weight: 700, fill: p.accent });
  s += text(400, 430, p.brand.toUpperCase(), { size: 26, weight: 800, fill: lighten(col, 0.75), ls: 6 });
  s += text(400, 468, "20000 mAh", { size: 16, weight: 600, fill: lighten(col, 0.55) });
  s += path("M 320 560 L 480 560", { stroke: p.accent, strokeWidth: 4, strokeLinecap: "round", opacity: 0.8 });
  return s;
}

export function camera(c: Ctx, p: DrawParams): string {
  const col = p.color;
  if (p.style === "action") {
    let s = shadow(c, 400, 560, 150, 14);
    s += rect(372, 520, 20, 26, { rx: 4, fill: "#374151" }) + rect(408, 520, 20, 26, { rx: 4, fill: "#374151" });
    s += rect(275, 300, 250, 225, { rx: 36, fill: c.lin([[lighten(col, 0.2), 0], [col, 0.5], ["#030712", 1]], 0, 0, 1, 1) });
    s += rect(445, 288, 46, 14, { rx: 7, fill: p.accent });
    s += rect(296, 322, 120, 120, { rx: 26, fill: "#0b0f19", stroke: "#374151", strokeWidth: 3 });
    s += lens(c, 356, 382, 38, "#6b7280");
    s += rect(432, 330, 74, 66, { rx: 12, fill: c.lin([["#0ea5e9", 0], ["#1e3a8a", 1]], 0, 0, 1, 1) });
    s += text(469, 372, "4K", { size: 24, weight: 800, fill: "#ffffff" });
    s += text(400, 490, p.brand.toUpperCase(), { size: 16, weight: 800, fill: "#e5e7eb", ls: 5 });
    return s;
  }
  let s = shadow(c, 410, 590, 260, 16);
  const shell = c.lin([[lighten(col, 0.2), 0], [col, 0.4], ["#050608", 1]], 0, 0, 0.3, 1);
  s += path("M 335 300 L 362 225 L 478 225 L 505 300 Z", { fill: shell });
  s += rect(392, 242, 58, 16, { rx: 4, fill: "#0b0f19" });
  s += rect(200, 268, 76, 26, { rx: 8, fill: metal(c, "#9ca3af") });
  s += ellipse(560, 278, 30, 10, { fill: metal(c, "#9ca3af") });
  s += rect(170, 290, 470, 260, { rx: 30, fill: shell });
  s += rect(170, 300, 120, 245, { rx: 42, fill: c.pattern(7, 7, rect(0, 0, 7, 7, { fill: "#111317" }) + circle(3.5, 3.5, 1.4, { fill: "#2b2f36" })) });
  s += text(420, 285, p.brand.toUpperCase(), { size: 17, weight: 800, fill: "#e5e7eb", ls: 4 });
  s += circle(600, 330, 7, { fill: p.accent });
  // lens
  s += circle(430, 432, 128, { fill: c.lin([["#52525b", 0], ["#18181b", 1]], 0, 0, 1, 1), stroke: "#71717a", strokeWidth: 4 });
  s += circle(430, 432, 114, { fill: "none", stroke: "#0a0a0a", strokeWidth: 16, strokeDasharray: "5 4" });
  s += circle(430, 432, 99, { fill: "none", stroke: p.accent, strokeWidth: 3 });
  s += circle(430, 432, 93, { fill: "#0a0a0a" });
  s += circle(430, 432, 78, { fill: c.rad([["#5b6aa6", 0], ["#1e1b4b", 0.45], ["#020617", 1]], 0.42, 0.38, 0.7) });
  s += ellipse(398, 398, 26, 15, { fill: "#ffffff", opacity: 0.35, transform: "rotate(-35 398 398)" });
  s += circle(462, 466, 9, { fill: "#a5b4fc", opacity: 0.35 });
  s += text(430, 326, "15–45 mm", { size: 12, weight: 600, fill: "#a1a1aa" });
  return s;
}

export function tv(c: Ctx, p: DrawParams): string {
  let s = shadow(c, 400, 612, 300, 12);
  s += path("M 215 545 L 182 606 L 200 606 L 238 545 Z", { fill: "#1f2937" });
  s += path("M 585 545 L 618 606 L 600 606 L 562 545 Z", { fill: "#1f2937" });
  s += rect(88, 150, 624, 398, { rx: 12, fill: "#0b0f19" });
  const clip = c.clip(rect(100, 162, 600, 360, { rx: 4 }));
  const scene =
    rect(100, 162, 600, 360, { fill: c.lin([[lighten(p.color, 0.1), 0], [lighten(p.accent, 0.35), 0.62], [p.accent, 1]]) }) +
    circle(560, 278, 54, { fill: c.rad([["#fff7d6", 0], ["#fde68a", 0.6], [p.accent, 1]]), opacity: 0.95 }) +
    path("M 100 430 L 230 300 L 330 400 L 430 280 L 580 430 L 700 350 L 700 522 L 100 522 Z", { fill: darken(p.color, 0.25), opacity: 0.85 }) +
    path("M 100 470 L 200 400 L 300 460 L 420 380 L 540 470 L 640 420 L 700 450 L 700 522 L 100 522 Z", { fill: darken(p.color, 0.5) }) +
    rect(100, 488, 600, 34, { fill: lighten(p.color, 0.2), opacity: 0.35 }) +
    path("M 210 220 q 10 -8 20 0 q 10 -8 20 0", { fill: "none", stroke: "#1e293b", strokeWidth: 3 }) +
    path("M 260 245 q 7 -6 14 0 q 7 -6 14 0", { fill: "none", stroke: "#1e293b", strokeWidth: 2.5 });
  s += g(scene, { clipPath: clip });
  s += text(400, 540, p.brand.toUpperCase(), { size: 11, weight: 700, fill: "#94a3b8", ls: 4 });
  s += circle(690, 540, 3, { fill: "#ef4444" });
  return s;
}

export function router(c: Ctx, p: DrawParams): string {
  let s = shadow(c, 400, 572, 260, 14);
  const ant = (x: number, rot: number) =>
    g(rect(-15, -230, 30, 235, { rx: 15, fill: c.lin([["#374151", 0], ["#0b0f19", 1]], 0, 0, 1, 0) }), {
      transform: `translate(${x} 440) rotate(${rot})`,
    });
  s += ant(250, -14) + ant(345, -4) + ant(455, 4) + ant(550, 14);
  s += path("M 190 440 L 610 440 Q 640 440 640 470 L 630 520 Q 625 548 595 548 L 205 548 Q 175 548 170 520 L 160 470 Q 160 440 190 440 Z", {
    fill: c.lin([["#374151", 0], ["#111827", 0.55], ["#030712", 1]]),
  });
  s += path("M 200 452 L 600 452", { stroke: "#4b5563", strokeWidth: 3, strokeLinecap: "round" });
  for (let i = 0; i < 6; i++) s += circle(400 + i * 34, 510, 6, { fill: i < 4 ? p.accent : "#22c55e", opacity: 0.95 });
  s += text(238, 516, p.brand.toUpperCase(), { size: 16, weight: 800, fill: "#9ca3af", ls: 3, anchor: "start" });
  s += path("M 380 300 q 20 -20 40 0 M 368 286 q 32 -32 64 0", { fill: "none", stroke: p.accent, strokeWidth: 4, strokeLinecap: "round", opacity: 0.7 });
  return s;
}

export const electronicsDrawers = { phone, laptop, headphones, earbuds, speaker, watch, keyboard, combo, mouse, hub, powerbank, camera, tv, router };

// re-export for compositions
export { poly };
