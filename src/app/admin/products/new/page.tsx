import type { Metadata } from "next";
import Link from "next/link";
import { getBrands, getCategories } from "@/lib/data/catalog";
import { AdminPageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  const categories = (await getCategories()).map((c) => ({ id: c.id, name: c.name, slug: c.slug, subcategories: c.subcategories.map((s) => ({ id: s.id, name: s.name })) }));
  return (
    <div>
      <AdminPageHeader
        title="Add product"
        description="New products appear in the store, category pages and search as soon as they are published."
        actions={
          <Link href="/admin/products" className="btn-outline">
            Cancel
          </Link>
        }
      />
      <ProductForm
        categories={categories}
        brands={(await getBrands()).map((b) => b.name)}
        initial={{
          name: "",
          slug: "",
          sku: "",
          brand: "",
          categoryId: "",
          subcategoryId: "",
          shortDescription: "",
          description: "",
          highlights: "",
          specifications: "",
          tags: "",
          mrp: "",
          price: "",
          stock: 0,
          lowStockThreshold: 10,
          variantLabel: "",
          variants: [],
          images: [],
          isActive: true,
          isFeatured: false,
          isNewArrival: true,
        }}
      />
    </div>
  );
}
