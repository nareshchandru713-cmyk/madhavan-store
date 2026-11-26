import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { getBrands, getCategories, getProductById } from "@/lib/data/catalog";
import { formatDateTime } from "@/lib/format";
import { paiseToInput } from "@/lib/money";
import { deleteProductAction } from "@/app/admin/actions";
import { AdminPageHeader, Flash } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const { saved } = await searchParams;
  const product = await getProductById(Number(id));
  if (!product) notFound();
  const categories = (await getCategories()).map((c) => ({ id: c.id, name: c.name, slug: c.slug, subcategories: c.subcategories.map((s) => ({ id: s.id, name: s.name })) }));

  return (
    <div>
      <AdminPageHeader
        title={product.name}
        description={`${product.sku} · ${product.source === "seed" ? "Seeded catalogue product" : "Added by admin"} · last updated ${formatDateTime(product.updatedAt)}`}
        actions={
          <>
            <Link href={`/product/${product.slug}`} target="_blank" className="btn-outline">
              <Eye size={16} /> View in store
            </Link>
            <form action={deleteProductAction}>
              <input type="hidden" name="id" value={product.id} />
              <ConfirmSubmit message={`Delete “${product.name}”? It will be removed from the store, carts and wishlists. Past orders keep their copy of the item.`} className="btn-danger">
                Delete product
              </ConfirmSubmit>
            </form>
          </>
        }
      />
      {saved && <Flash>{saved === "created" ? "Product created and published." : "Changes saved."}</Flash>}
      <ProductForm
        key={product.updatedAt}
        categories={categories}
        brands={(await getBrands()).map((b) => b.name)}
        initial={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          sku: product.sku,
          brand: product.brandName,
          categoryId: product.categoryId,
          subcategoryId: product.subcategoryId,
          shortDescription: product.shortDescription,
          description: product.description,
          highlights: product.highlights.join("\n"),
          specifications: product.specifications.map((s) => `${s.label}: ${s.value}`).join("\n"),
          tags: product.tags.join(", "),
          mrp: paiseToInput(product.originalPrice),
          price: paiseToInput(product.sellingPrice),
          stock: product.variants.length ? 0 : product.stock,
          lowStockThreshold: product.lowStockThreshold,
          variantLabel: product.variantLabel,
          variants: product.variants.map((v) => ({
            id: v.id,
            name: v.name,
            sku: v.sku,
            mrp: v.hasOwnPrice ? paiseToInput(v.originalPrice) : "",
            price: v.hasOwnPrice ? paiseToInput(v.sellingPrice) : "",
            stock: v.stock,
          })),
          images: product.images.map((i) => ({ url: i.url, alt: i.alt })),
          isActive: product.isActive,
          isFeatured: product.isFeatured,
          isNewArrival: product.isNewArrival,
        }}
      />
    </div>
  );
}
