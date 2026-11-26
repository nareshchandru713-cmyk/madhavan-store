import type { ArtSpec } from "@/lib/art/core";

export type CatalogVariant = {
  /** Appended to the product SKU, e.g. "M" → "CL-MSH-001-M". */
  suffix: string;
  name: string;
  stock: number;
  /** Rupees. Omit both to use the product price. */
  mrp?: number;
  price?: number;
};

export type CatalogProduct = {
  sku: string;
  name: string;
  brand: string;
  subcategory: string;
  shortDescription: string;
  description: string;
  highlights: string[];
  specs: Array<[label: string, value: string]>;
  tags: string[];
  /** Maximum retail price in rupees (original price). */
  mrp: number;
  /** Selling price in rupees. Equal to `mrp` for regular-priced items. */
  price: number;
  /** Stock for products without variants. */
  stock?: number;
  variantLabel?: string;
  variants?: CatalogVariant[];
  featured?: boolean;
  newArrival?: boolean;
  lowStockThreshold?: number;
  art: ArtSpec;
  /** Target average for generated demo reviews. */
  rating: number;
  /** Number of demo reviews to generate. */
  reviews: number;
};

export type CatalogCategory = {
  slug: string;
  code: string;
  name: string;
  tagline: string;
  description: string;
  accent: string;
  bg: string;
  subcategories: Array<{ slug: string; name: string; code: string }>;
};

export type CatalogBrand = { name: string; description: string };
