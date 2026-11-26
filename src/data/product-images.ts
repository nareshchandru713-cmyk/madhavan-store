import fs from "node:fs";
import path from "node:path";
import { DEFAULT_PRODUCT_IMAGES } from "@/lib/images";

export { DEFAULT_PRODUCT_IMAGES, categoryImagePath, placeholderImagePath } from "@/lib/images";

/**
 * Central product-image mapping.
 *
 * src/data/product-images.json maps each SKU to an ordered list of images
 * (first = main photo). To replace a product image, put the file in /public/images/...
 * and change the entry in the JSON — no application code changes are needed.
 * Images can also be changed per product from the admin dashboard.
 */
export type ImageEntry = { src: string; alt: string };
export type ImageMap = Record<string, ImageEntry[]>;

export const IMAGE_MAP_FILE = "src/data/product-images.json";

/** Products composed into each category tile (last one sits in front). */
export const CATEGORY_TILE_SKUS: Record<string, [string, string, string]> = {
  electronics: ["EL-HPH-001", "EL-SWT-001", "EL-SPH-001"],
  clothing: ["CL-SHO-001", "CL-DRS-001", "CL-HOD-001"],
  groceries: ["GR-OIL-001", "GR-BEV-001", "GR-RIC-001"],
  household: ["HH-KIT-001", "HH-CLN-001", "HH-DEC-001"],
};

export function loadImageMap(root = process.cwd()): ImageMap {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, IMAGE_MAP_FILE), "utf8")) as ImageMap;
  } catch {
    return {};
  }
}

export function imagesForSku(map: ImageMap, sku: string, name: string): ImageEntry[] {
  const mapped = map[sku];
  if (mapped?.length) return mapped;
  const [main, feature] = DEFAULT_PRODUCT_IMAGES(sku);
  return [
    { src: main, alt: name },
    { src: feature, alt: `${name} – key features` },
  ];
}
