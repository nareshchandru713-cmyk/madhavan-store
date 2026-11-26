/**
 * Generates the store's original artwork into public/images and updates the
 * central product → image mapping (src/data/product-images.json).
 *
 *   npm run assets:generate
 *
 * Existing mapping entries are preserved, so if you point a SKU at your own
 * photo (e.g. "/images/products/custom/el-sph-001.jpg") it is not overwritten.
 */
import fs from "node:fs";
import path from "node:path";
import { renderBannerSvg, renderCategoryTile, renderFeatureSvg, renderPlaceholderSvg, renderProductSvg } from "@/lib/art";
import { CATALOG, CATEGORIES, artProductBySku, toArtProduct, validateCatalog } from "@/data/catalog";
import { allBannerDefs } from "@/data/banners";
import { CATEGORY_TILE_SKUS, DEFAULT_PRODUCT_IMAGES, IMAGE_MAP_FILE, type ImageMap } from "@/data/product-images";

const root = process.cwd();
const out = (...p: string[]) => path.join(root, "public", "images", ...p);

function write(file: string, content: string) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function main() {
  const summary = validateCatalog();
  console.log(`Catalogue OK: ${summary.products} products`, summary.perCategory);

  let products = 0;
  for (const p of CATALOG) {
    const art = toArtProduct(p);
    const [main, feature] = DEFAULT_PRODUCT_IMAGES(p.sku);
    write(path.join(root, "public", main), renderProductSvg(art));
    write(path.join(root, "public", feature), renderFeatureSvg(art));
    products++;
  }
  console.log(`Wrote ${products * 2} product images`);

  for (const cat of CATEGORIES) {
    const items = CATEGORY_TILE_SKUS[cat.slug].map(artProductBySku);
    write(out("categories", `${cat.slug}.svg`), renderCategoryTile(cat.name, cat.bg, cat.accent, items));
    write(out("placeholders", `${cat.slug}.svg`), renderPlaceholderSvg(cat.slug, cat.bg, `${cat.name} product`));
  }
  write(out("placeholders", "product.svg"), renderPlaceholderSvg("household", "#e2e8f0", "Product image"));
  console.log(`Wrote ${CATEGORIES.length} category tiles and ${CATEGORIES.length + 1} placeholders`);

  const banners = allBannerDefs();
  for (const b of banners) {
    write(
      out("banners", `${b.slug}.svg`),
      renderBannerSvg({
        slug: b.slug,
        label: `${b.eyebrow}: ${b.title}`,
        from: b.art.from,
        to: b.art.to,
        motif: b.art.motif,
        accent: b.art.accent,
        items: b.art.items.map((it) => ({ product: artProductBySku(it.sku), x: it.x, y: it.y, scale: it.scale })),
      }),
    );
  }
  console.log(`Wrote ${banners.length} banners`);

  // Central image mapping – keep any custom entries, add missing SKUs.
  const mapFile = path.join(root, IMAGE_MAP_FILE);
  const existing: ImageMap = fs.existsSync(mapFile) ? JSON.parse(fs.readFileSync(mapFile, "utf8")) : {};
  const next: ImageMap = {};
  let added = 0;
  for (const p of CATALOG) {
    if (existing[p.sku]?.length) {
      next[p.sku] = existing[p.sku];
      continue;
    }
    const [main, feature] = DEFAULT_PRODUCT_IMAGES(p.sku);
    next[p.sku] = [
      { src: main, alt: p.name },
      { src: feature, alt: `${p.name} – key features` },
    ];
    added++;
  }
  write(mapFile, JSON.stringify(next, null, 2) + "\n");
  console.log(`Image mapping: ${Object.keys(next).length} SKUs (${added} added) → ${IMAGE_MAP_FILE}`);
}

main();
