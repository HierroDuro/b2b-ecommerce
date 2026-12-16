import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Star, ChevronRight } from "lucide-react";

import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { ProductVariantPanel } from "@/components/products/product-variant-panel";
import { ProductImageGallery } from "@/components/products/product-image-gallery";
import { CompactProductCard } from "@/components/products/product-card-compact";
import { prisma } from "@/lib/prisma";
import { COMPACT_GRID_CLASS } from "@/lib/compact-card";
import { toVariantDTOs } from "@/lib/variants";
import { siteConfig } from "@/config/site";
import type { ProductDTO } from "@/types/product";

interface ProductPageParams {
  params: Promise<{ id: string }>;
}

/**
 * Same visibility rule as the public catalog API (see /api/products): only
 * an inactive product (an explicit admin toggle) is hidden from customers.
 * Out-of-stock products still get a page — see the "Disponible"/"No
 * disponible" badge below — since Consultar stays open on them (e.g. to
 * ask when they'll be back in stock).
 */
async function getVisibleProduct(id: string) {
  return prisma.product.findFirst({
    where: { id, isActive: true },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { order: "asc" } },
      variants: { orderBy: { order: "asc" } },
    },
  });
}

/** Cuántos productos se muestran debajo del producto, para seguir mirando. */
const RELATED_COUNT = 10;

/** Mezcla una lista al azar (Fisher-Yates). */
function shuffle<T>(items: T[]): T[] {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

/**
 * Productos para seguir viendo: una selección variada de TODO el catálogo (no solo
 * de la categoría del producto que se está mirando). Se reparte de a uno por
 * categoría, al azar, para que se vea la mayor variedad posible, y cambia en
 * cada visita. Se dejan afuera los que todavía no tienen precio.
 */
async function getRelatedProducts(currentId: string): Promise<ProductDTO[]> {
  const pool = await prisma.product.findMany({
    where: { isActive: true, id: { not: currentId }, price: { gt: 0 } },
    select: { id: true, categoryId: true },
  });

  const byCategory = new Map<string, string[]>();
  for (const p of pool) byCategory.set(p.categoryId, [...(byCategory.get(p.categoryId) ?? []), p.id]);
  const queues = shuffle([...byCategory.values()].map((ids) => shuffle(ids)));

  const ids: string[] = [];
  while (ids.length < RELATED_COUNT && queues.some((q) => q.length > 0)) {
    for (const queue of queues) {
      const next = queue.pop();
      if (next && ids.length < RELATED_COUNT) ids.push(next);
    }
  }
  if (ids.length === 0) return [];

  const rows = await prisma.product.findMany({
    where: { id: { in: ids } },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { order: "asc" } },
      variants: { orderBy: { order: "asc" } },
    },
  });
  // Mantener el orden mezclado que se eligió arriba.
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids
    .map((id) => byId.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({
      ...p,
      price: Number(p.price),
      originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
      images: p.images.map((i) => i.url),
      variants: toVariantDTOs(p.variants),
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    }));
}

export async function generateMetadata({ params }: ProductPageParams): Promise<Metadata> {
  const { id } = await params;
  const product = await getVisibleProduct(id);

  if (!product) {
    return { title: "Producto no encontrado" };
  }

  const description = product.description.slice(0, 160);

  return {
    title: product.name,
    description,
    openGraph: {
      type: "website",
      title: product.name,
      description,
      images: [{ url: product.imageUrl }],
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description,
    },
  };
}

export default async function ProductPage({ params }: ProductPageParams) {
  const { id } = await params;
  const product = await getVisibleProduct(id);

  if (!product) notFound();

  const related = await getRelatedProducts(product.id);
  const gallery = [product.imageUrl, ...product.images.map((i) => i.url)];
  const price = Number(product.price);
  const originalPrice = product.originalPrice ? Number(product.originalPrice) : null;
  const variants = toVariantDTOs(product.variants);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.sku,
    brand: { "@type": "Brand", name: product.brand },
    image: gallery.map((url) => `${siteConfig.url}${url}`),
    offers: {
      "@type": "Offer",
      priceCurrency: "ARS",
      price,
      availability:
        product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${siteConfig.url}/productos/${product.id}`,
    },
  };

  return (
    <div className="min-h-screen">
      <Header />
      {/* Static JSON-LD we build ourselves from trusted DB fields, not user input. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main
        className="mx-auto max-w-6xl px-6 pb-24 lg:px-10"
        style={{ paddingTop: "calc(var(--header-h) + 32px)" }}
      >
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Inicio
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span>{product.category.name}</span>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="truncate text-foreground">{product.name}</span>
        </nav>

        <div className="grid items-start gap-10 lg:grid-cols-2">
          <ProductImageGallery images={gallery} alt={product.name} />

          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {product.isFeatured && (
                <Badge variant="highlight" className="gap-1 px-2.5 py-1">
                  <Star className="h-3 w-3 fill-current" />
                  Destacado
                </Badge>
              )}
              {product.isOnSale && (
                <Badge variant="destructive" className="px-2.5 py-1">
                  Oferta
                </Badge>
              )}
              <Badge variant={product.stock > 0 ? "success" : "brand"} className="px-2.5 py-1">
                {product.stock > 0 ? "Disponible" : "Consultar entrega"}
              </Badge>
              <Badge variant="outline">{product.category.name}</Badge>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {product.name}
            </h1>

            <p className="text-sm text-muted-foreground">
              Marca <span className="font-medium text-foreground">{product.brand}</span>
            </p>

            <ProductVariantPanel
              productId={product.id}
              productName={product.name}
              price={price}
              originalPrice={originalPrice}
              isOnSale={product.isOnSale}
              optionName={product.optionName}
              variants={variants}
            />

            <div className="mt-4 border-t border-border pt-4">
              <h2 className="text-sm font-semibold text-foreground">Descripción</h2>
              <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
                {product.description}
              </p>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section aria-labelledby="mas-productos" className="mt-5 border-t border-border pt-5">
            <h2
              id="mas-productos"
              className="mb-5 flex items-center gap-2.5 text-lg font-semibold tracking-tight text-foreground"
            >
              <span
                aria-hidden
                className="h-6 w-1.5 rounded-full bg-gradient-to-b from-[hsl(var(--aurora-1))] to-[hsl(var(--aurora-2))]"
              />
              Más productos para ver
            </h2>
            {/* En celular se muestran 9 (3 filas completas); desde lg, los 10 (2 filas de 5). */}
            <div className={COMPACT_GRID_CLASS + " [&>*:nth-child(n+10)]:hidden lg:[&>*:nth-child(n+10)]:block"}>
              {related.map((item) => (
                <CompactProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
