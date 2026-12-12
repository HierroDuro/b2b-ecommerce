"use client";

import { Tag } from "lucide-react";

import { AutoScroller } from "@/components/layout/auto-scroller";
import { CompactProductCard } from "@/components/products/product-card-compact";
import type { ProductDTO } from "@/types/product";

/** Continuously scrolling strip of on-sale products. The scrolling behavior
 * (idle drift, edge run, hover hold, touch) lives in `AutoScroller`, which the
 * brands strip shares. */
export function OffersMarquee({ offers }: { offers: ProductDTO[] }) {
  if (offers.length === 0) return null;

  return (
    <div className="mb-10">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
        <Tag className="h-4 w-4 text-primary" />
        Ofertas de la semana
      </h2>
      <AutoScroller
        items={offers}
        getKey={(product) => product.id}
        trackClassName="gap-3 lg:gap-5"
        renderItem={(product) => (
          <CompactProductCard
            product={product}
            draggable={false}
            className="w-[calc((100vw-3rem-1rem)/3)] shrink-0 sm:w-[calc((100vw-3rem-1.5rem)/3)] lg:w-[203px]"
          />
        )}
      />
    </div>
  );
}
