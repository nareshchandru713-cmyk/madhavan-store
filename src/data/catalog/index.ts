import type { ArtProduct } from "@/lib/art";
import { BRANDS, CATEGORIES } from "./categories";
import { CLOTHING } from "./clothing";
import { ELECTRONICS } from "./electronics";
import { GROCERIES } from "./groceries";
import { HOUSEHOLD } from "./household";
import type { CatalogCategory, CatalogProduct } from "./types";

export { BRANDS, CATEGORIES };
export type { CatalogCategory, CatalogProduct, CatalogVariant, CatalogBrand } from "./types";

export type CatalogEntry = CatalogProduct & { category: string };

const BY_CATEGORY: Record<string, CatalogProduct[]> = {
  electronics: ELECTRONICS,
  clothing: CLOTHING,
  groceries: GROCERIES,
  household: HOUSEHOLD,
};

export const CATALOG: CatalogEntry[] = CATEGORIES.flatMap((cat) =>
  (BY_CATEGORY[cat.slug] ?? []).map((p) => ({ ...p, category: cat.slug })),
);

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90)
    .replace(/-+$/g, "");
}

export const productSlug = (p: Pick<CatalogProduct, "name">) => slugify(p.name);

export function getCategory(slug: string): CatalogCategory {
  const cat = CATEGORIES.find((c) => c.slug === slug);
  if (!cat) throw new Error(`Unknown category ${slug}`);
  return cat;
}

export function findCatalogProduct(sku: string): CatalogEntry | undefined {
  return CATALOG.find((p) => p.sku === sku);
}

export function toArtProduct(p: CatalogEntry): ArtProduct {
  const cat = getCategory(p.category);
  return {
    sku: p.sku,
    name: p.name,
    brand: p.brand,
    art: p.art,
    categoryBg: cat.bg,
    categoryName: cat.name,
    highlights: p.highlights,
  };
}

export function artProductBySku(sku: string): ArtProduct {
  const p = findCatalogProduct(sku);
  if (!p) throw new Error(`Unknown SKU ${sku}`);
  return toArtProduct(p);
}

/** Throws with a list of problems if the catalogue data is inconsistent. */
export function validateCatalog(): { products: number; perCategory: Record<string, number> } {
  const problems: string[] = [];
  const skus = new Set<string>();
  const slugs = new Set<string>();
  const brandNames = new Set(BRANDS.map((b) => b.name));
  const perCategory: Record<string, number> = {};
  const perSub = new Map<string, number>();

  for (const p of CATALOG) {
    const cat = CATEGORIES.find((c) => c.slug === p.category)!;
    perCategory[p.category] = (perCategory[p.category] ?? 0) + 1;
    perSub.set(`${p.category}/${p.subcategory}`, (perSub.get(`${p.category}/${p.subcategory}`) ?? 0) + 1);
    if (skus.has(p.sku)) problems.push(`Duplicate SKU ${p.sku}`);
    skus.add(p.sku);
    const slug = productSlug(p);
    if (slugs.has(slug)) problems.push(`Duplicate slug ${slug}`);
    slugs.add(slug);
    if (!brandNames.has(p.brand)) problems.push(`${p.sku}: unknown brand ${p.brand}`);
    if (!cat.subcategories.some((s) => s.slug === p.subcategory)) problems.push(`${p.sku}: subcategory ${p.subcategory} not in ${p.category}`);
    if (!Number.isInteger(p.mrp) || !Number.isInteger(p.price) || p.price <= 0) problems.push(`${p.sku}: prices must be positive whole rupees`);
    if (p.price > p.mrp) problems.push(`${p.sku}: selling price ${p.price} exceeds MRP ${p.mrp}`);
    if (!p.name || !p.shortDescription || !p.description) problems.push(`${p.sku}: missing text`);
    if (p.highlights.length < 3) problems.push(`${p.sku}: needs at least 3 highlights`);
    if (p.specs.length < 5) problems.push(`${p.sku}: needs at least 5 specifications`);
    if (p.tags.length < 3) problems.push(`${p.sku}: needs at least 3 tags`);
    if (p.rating < 1 || p.rating > 5 || p.reviews < 2) problems.push(`${p.sku}: invalid demo review settings`);
    if (p.variants?.length) {
      if (!p.variantLabel) problems.push(`${p.sku}: variants need a variantLabel`);
      const first = p.variants[0];
      if (first.price != null || first.mrp != null) problems.push(`${p.sku}: first variant must use the product price`);
      const vSkus = new Set<string>();
      for (const v of p.variants) {
        if (vSkus.has(v.suffix)) problems.push(`${p.sku}: duplicate variant ${v.suffix}`);
        vSkus.add(v.suffix);
        if ((v.price == null) !== (v.mrp == null)) problems.push(`${p.sku}-${v.suffix}: set both price and mrp`);
        if (v.price != null && v.mrp != null && v.price > v.mrp) problems.push(`${p.sku}-${v.suffix}: price exceeds MRP`);
        if (v.stock < 0) problems.push(`${p.sku}-${v.suffix}: negative stock`);
      }
    } else if (p.stock == null || p.stock < 0) {
      problems.push(`${p.sku}: stock required for products without variants`);
    }
  }
  for (const cat of CATEGORIES) {
    if ((perCategory[cat.slug] ?? 0) < 15) problems.push(`${cat.slug}: needs at least 15 products`);
    for (const sub of cat.subcategories) {
      if (!perSub.get(`${cat.slug}/${sub.slug}`)) problems.push(`${cat.slug}/${sub.slug}: no products`);
    }
  }
  if (problems.length) throw new Error("Catalogue validation failed:\n- " + problems.join("\n- "));
  return { products: CATALOG.length, perCategory };
}
