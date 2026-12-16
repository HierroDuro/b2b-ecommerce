"use client";

import * as React from "react";
import { Tag } from "lucide-react";

import { CompactProductCard } from "@/components/products/product-card-compact";
import { COMPACT_CARD_SKELETON_CLASS, COMPACT_GRID_CLASS } from "@/lib/compact-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCuratedFeed } from "@/hooks/use-curated-feed";
import { memoryToRestore, saveMemory } from "@/lib/catalog-memory";

/** How many sections are visible up front, and how many more get revealed
 * each time the sentinel at the bottom scrolls into view. */
const INITIAL_SECTIONS = 2;
const SECTIONS_PER_REVEAL = 2;

/**
 * The homepage's default browsing feed (shown when no search/filters are
 * active — see Storefront): a few rows of one category, then the next,
 * cycling back through for a second batch, exactly as the curated API
 * response already orders them. "Infinite scroll" here is a progressive
 * reveal of sections already fetched in one request, not repeated network
 * calls — the whole catalog is small enough that this is simpler and just
 * as smooth.
 */
export function CuratedProductFeed() {
  const { data, isLoading, isError } = useCuratedFeed();
  // Al volver desde un producto con la flecha "atrás", se parte de las mismas
  // secciones que ya tenías desplegadas (ver lib/catalog-memory.ts).
  const [visibleCount, setVisibleCount] = React.useState(() =>
    Math.max(INITIAL_SECTIONS, memoryToRestore().sections ?? INITIAL_SECTIONS),
  );

  React.useEffect(() => {
    saveMemory({ sections: visibleCount });
  }, [visibleCount]);
  const sentinelRef = React.useRef<HTMLDivElement>(null);

  const totalSections = data?.sections.length ?? 0;

  React.useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + SECTIONS_PER_REVEAL, totalSections));
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [totalSections]);

  if (isError) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center text-sm text-destructive">
        Ocurrió un error al cargar los productos. Probá de nuevo en unos segundos.
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="space-y-10">
        {Array.from({ length: INITIAL_SECTIONS }).map((_, i) => (
          <div key={i} className="space-y-4">
            <Skeleton className="h-6 w-40" />
            <div className={COMPACT_GRID_CLASS}>
              {Array.from({ length: 8 }).map((_, j) => (
                <Skeleton key={j} className={COMPACT_CARD_SKELETON_CLASS} />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const visibleSections = data.sections.slice(0, visibleCount);

  return (
    <div className="space-y-10">
      {visibleSections.map((section, sectionIndex) => {
        const isOfertas = section.categorySlug === "ofertas";
        return (
          <section key={`${section.categorySlug}-${sectionIndex}`} className="space-y-4">
            <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-foreground">
              {isOfertas ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
                  <Tag className="h-3.5 w-3.5" />
                </span>
              ) : (
                <span
                  aria-hidden
                  className="h-6 w-1.5 rounded-full bg-gradient-to-b from-[hsl(var(--aurora-1))] to-[hsl(var(--aurora-2))]"
                />
              )}
              {section.categoryName}
            </h2>
            <div className={COMPACT_GRID_CLASS}>
              {section.products.map((product) => (
                <CompactProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        );
      })}

      {visibleCount < totalSections && <div ref={sentinelRef} className="h-10" />}
    </div>
  );
}
