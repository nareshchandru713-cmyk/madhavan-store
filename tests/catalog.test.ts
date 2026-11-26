import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOG, CATEGORIES, toArtProduct, validateCatalog } from "@/data/catalog";
import { allBannerDefs } from "@/data/banners";
import { imagesForSku, loadImageMap } from "@/data/product-images";
import { renderFeatureSvg, renderProductSvg } from "@/lib/art";
import { discountPercent } from "@/lib/pricing";

const publicDir = path.join(process.cwd(), "public");

describe("catalogue data", () => {
  it("passes validation with 60–80 products across all four categories", () => {
    const summary = validateCatalog();
    expect(summary.products).toBeGreaterThanOrEqual(60);
    expect(summary.products).toBeLessThanOrEqual(80);
    for (const c of CATEGORIES) expect(summary.perCategory[c.slug]).toBeGreaterThanOrEqual(15);
  });

  it("covers every subcategory", () => {
    for (const c of CATEGORIES) {
      for (const s of c.subcategories) {
        expect(CATALOG.some((p) => p.category === c.slug && p.subcategory === s.slug), `${c.slug}/${s.slug}`).toBe(true);
      }
    }
  });

  it("mixes regular-priced and discounted products with sane prices", () => {
    const regular = CATALOG.filter((p) => p.price === p.mrp).length;
    const discounted = CATALOG.filter((p) => p.price < p.mrp).length;
    expect(regular).toBeGreaterThan(5);
    expect(discounted).toBeGreaterThan(regular);
    for (const p of CATALOG) {
      expect(p.price).toBeLessThanOrEqual(p.mrp);
      expect(discountPercent(p.mrp * 100, p.price * 100)).toBeLessThanOrEqual(60);
    }
  });

  it("has a mapped, existing image file for every product", () => {
    const map = loadImageMap();
    for (const p of CATALOG) {
      const images = imagesForSku(map, p.sku, p.name);
      expect(images.length, p.sku).toBeGreaterThanOrEqual(1);
      for (const img of images) {
        expect(img.alt.length, `${p.sku} alt`).toBeGreaterThan(3);
        if (img.src.startsWith("/images/")) expect(fs.existsSync(path.join(publicDir, img.src)), img.src).toBe(true);
      }
    }
  });

  it("has banner, category tile and placeholder artwork on disk", () => {
    for (const b of allBannerDefs()) expect(fs.existsSync(path.join(publicDir, "images/banners", `${b.slug}.svg`)), b.slug).toBe(true);
    for (const c of CATEGORIES) {
      expect(fs.existsSync(path.join(publicDir, "images/categories", `${c.slug}.svg`))).toBe(true);
      expect(fs.existsSync(path.join(publicDir, "images/placeholders", `${c.slug}.svg`))).toBe(true);
    }
  });

  it("renders original artwork for every product", () => {
    for (const p of CATALOG) {
      const art = toArtProduct(p);
      const main = renderProductSvg(art);
      const feature = renderFeatureSvg(art);
      expect(main.startsWith("<svg"), p.sku).toBe(true);
      expect(main.trim().endsWith("</svg>"), p.sku).toBe(true);
      expect(main).not.toContain("NaN");
      expect(feature).not.toContain("NaN");
      expect(feature).not.toContain("undefined");
    }
  });
});
