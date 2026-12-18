"use client";

import { CompactProductCard } from "@/components/products/product-card-compact";
import { useProductFilters } from "@/components/products/product-filters-context";
import { COMPACT_GRID_CLASS } from "@/lib/compact-card";
import type { ProductDTO } from "@/types/product";

/** Sección aparte de la portada para los escritorios: son muebles y no se
 * mezclan con el catálogo de tecnología. Se oculta cuando hay un filtro o una
 * búsqueda, para que los resultados queden a la vista. */
export function DesksSection({ products }: { products: ProductDTO[] }) {
  const { activeFilterCount, filters } = useProductFilters();

  if (products.length === 0 || activeFilterCount > 0 || filters.search.trim()) return null;

  return (
    <section
      aria-labelledby="escritorios-titulo"
      // En teléfono el marco sobresale del margen de la página, así las casillas
      // miden igual que las del catálogo y el precio entra entero.
      className="-mx-3 my-8 rounded-2xl border border-border bg-card p-3 shadow-soft sm:mx-0 sm:p-6"
    >
      <h2 id="escritorios-titulo" className="text-xl font-semibold tracking-tight text-foreground">
        Escritorios
      </h2>
      <p className="mb-4 mt-1 text-sm text-muted-foreground">
        Melamina de 18 mm. Se entregan desarmados en caja.
      </p>
      <div className={COMPACT_GRID_CLASS}>
        {products.map((product) => (
          <CompactProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
