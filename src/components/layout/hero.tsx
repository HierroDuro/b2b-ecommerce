"use client";

import * as React from "react";
import { motion } from "framer-motion";

import { FilterPanelContent } from "@/components/products/filter-panel-content";
import { CompactProductCard } from "@/components/products/product-card-compact";
import { useProductFilters } from "@/components/products/product-filters-context";
import type { BrandOptionDTO, CategoryDTO, ProductDTO } from "@/types/product";

interface HeroProps {
  showcaseProducts: ProductDTO[];
  categories: CategoryDTO[];
  brands: BrandOptionDTO[];
}

/**
 * Homepage hero: a two-column, conversion-first fold. Left side answers
 * "what do we sell, and why should I buy here" in one glance (headline,
 * value props, CTA); right side shows real catalog products — not a stock
 * photo — as proof that there's an actual, priced product range behind
 * the pitch. Kept deliberately calm (no decorative blobs, one restrained
 * brand gradient) per the corporate-B2B direction.
 */
export function Hero({ showcaseProducts, categories, brands }: HeroProps) {
  const showcase = showcaseProducts.slice(0, 9);

  // The desktop filters live up here now (under the headline), far above the
  // results grid — so when a filter gets turned on, jump down to the catalog
  // instead of leaving the person looking at an unchanged hero.
  const { filters, activeFilterCount } = useProductFilters();
  // Qué filtros hay puestos (sin la búsqueda): sirve para notar que una marca
  // reemplazó a otro filtro aunque la cantidad total siga igual.
  const filterKey = `${filters.categorySlugs.join(",")}|${filters.brands.join(",")}|${filters.onSale}|${filters.featuredOnly}`;
  const previousCount = React.useRef(activeFilterCount);
  const previousKey = React.useRef(filterKey);
  React.useEffect(() => {
    const increased = activeFilterCount > previousCount.current;
    const replaced =
      activeFilterCount > 0 && activeFilterCount === previousCount.current && filterKey !== previousKey.current;
    if ((increased || replaced) && window.matchMedia("(min-width: 1024px)").matches) {
      document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    previousCount.current = activeFilterCount;
    previousKey.current = filterKey;
  }, [activeFilterCount, filterKey]);

  return (
    <section className="grid gap-6 py-5 sm:py-8 lg:grid-cols-[1fr_1.35fr] lg:items-start lg:gap-16 lg:pb-14 lg:pt-4">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        {/* Headline hidden on purpose, but kept for screen readers and SEO. */}
        <h1 className="sr-only">Todo lo que tu empresa necesita, en un solo proveedor.</h1>

        {/* Botones "Ver catálogo" y "Conocé nuestros servicios" (/servicios) quitados a pedido. */}

        {/* Desktop filters, right under the headline block. Capped height with
            its own scroll so a long category/brand list never pushes the page
            taller than the showcase panel next to it. Phones/tablets keep the
            "Filtros" dialog above the results instead. */}
        <div className="hidden lg:block">
          <div className="rounded-xl border border-border bg-card p-5 shadow-soft">
            <FilterPanelContent categories={categories} brands={brands} showTitle={false} compact />
          </div>
        </div>

        {/* Phone/tablet get the same "9 cheapest, real and clickable" proof
            as the desktop panel, just as a plain 3x3 grid (3 columns wrap
            the 9 items into 3 rows on their own) instead of the desktop's
            bigger showcase panel — that one needs the extra width of the
            two-column desktop grid to be worth the space. */}
        <div className="lg:hidden">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {showcase.map((product) => (
              <CompactProductCard key={product.id} product={product} badges={false} showOriginalPrice={false} />
            ))}
          </div>
        </div>
      </motion.div>

      {/* Desktop showcase panel: a 3x3 grid of the 9 cheapest products,
          big enough to actually fill the right column's height instead of
          floating as a small, mostly-empty box next to the text — a single
          horizontal row forced the cards down to icon size to fit all 9
          without scrolling, which read as broken/too small. Phone/tablet
          get the plain 3x3 row above instead (rendered inline with the
          text) — this panel needs the extra width of the two-column
          desktop grid to fit 9 cards without feeling cramped. */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
        className="relative mx-auto hidden w-full max-w-2xl min-w-0 lg:block"
      >
        <div className="relative overflow-hidden rounded-3xl bg-secondary/70 p-5">
          {/* Faint dot-grid texture — the only decorative touch, confined to
              this one panel instead of washing over the whole page. */}
          <div
            aria-hidden
            className="absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage: "radial-gradient(hsl(var(--primary) / 0.25) 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}
          />

          <p className="relative mb-4 text-sm font-semibold text-foreground">
            Lo más barato de la tienda
          </p>

          <div className="relative grid grid-cols-3 gap-3">
            {showcase.map((product) => (
              <ShowcaseCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}

/** La casilla de "Lo más barato" es la misma que usa todo el catálogo
 * (ver product-card-compact.tsx), así todas miden igual. */
function ShowcaseCard({ product }: { product: ProductDTO }) {
  return <CompactProductCard product={product} badges={false} showOriginalPrice={false} />;
}
