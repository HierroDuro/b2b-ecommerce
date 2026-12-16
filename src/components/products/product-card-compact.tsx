"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

import { cn, formatCurrency } from "@/lib/utils";
import { lowestPrice } from "@/lib/variants";
import type { ProductDTO } from "@/types/product";

interface CompactProductCardProps {
  product: ProductDTO;
  /** Chapitas "Stock" / "Consultar stock" / "Oferta" sobre la foto. El hero las deja afuera. */
  badges?: boolean;
  /** Precio tachado cuando está en oferta. */
  showOriginalPrice?: boolean;
  draggable?: boolean;
  className?: string;
  /** Solo para el panel de administración: en vez de llevar a la página del
   * producto, la casilla es un botón que abre el editor. */
  onSelect?: () => void;
  /** Solo admin: elementos extra superpuestos sobre la foto (stock, estado...). */
  overlay?: ReactNode;
  /** Solo admin: casilla atenuada (producto inactivo). */
  dimmed?: boolean;
}

/**
 * Casilla compacta de producto: foto cuadrada sobre fondo blanco, nombre en una
 * sola línea y precio. Es la misma casilla que usa el hero en "Lo más barato"; el catálogo, la búsqueda y las ofertas la reutilizan para que
 * todas midan igual. El detalle completo (descripción, consulta) está en la
 * página del producto.
 */
export function CompactProductCard({
  product,
  badges = true,
  showOriginalPrice = true,
  draggable,
  className,
  onSelect,
  overlay,
  dimmed,
}: CompactProductCardProps) {
  const outOfStock = product.stock <= 0;
  const variants = product.variants ?? [];
  const fromPrice = lowestPrice(product.price, variants);
  // "Desde" solo cuando elegir una opción puede cambiar el precio.
  const pricesVary =
    variants.some((v) => (v.price ?? product.price) !== fromPrice) || product.price !== fromPrice;
  const strikePrice = showOriginalPrice && product.isOnSale ? product.originalPrice : null;

  const cardClass = cn(
    // Marco del azul del logo (--brand-blue, ver globals.css).
    "block min-w-0 overflow-hidden rounded-xl border-2 border-[hsl(var(--brand-blue))] bg-card p-2 shadow-card transition-transform hover:z-10 hover:scale-105 active:scale-95 sm:p-2.5",
    onSelect && "w-full cursor-pointer text-left",
    dimmed && "opacity-60 saturate-50",
    className,
  );

  const content = (
    <>
      {/* Fondo blanco fijo (no cambia con el tema): las fotos son sobre blanco. */}
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-white">
        {badges && (
          <div className="absolute left-1 top-1 z-10 flex flex-col items-start gap-0.5">
            {product.isOnSale && (
              <span className="rounded-full bg-destructive px-1.5 py-0.5 text-[9px] font-semibold leading-none text-destructive-foreground shadow-soft sm:text-[10px]">
                Oferta
              </span>
            )}
            <span
              className={cn(
                "whitespace-nowrap rounded-full px-1 py-0.5 text-[7.5px] font-semibold leading-none text-white shadow-soft sm:px-1.5 sm:text-[10px]",
                outOfStock ? "bg-[hsl(var(--brand-blue))]" : "bg-emerald-600",
              )}
            >
              {outOfStock ? "Consultar stock" : "Stock"}
            </span>
          </div>
        )}
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          loading="lazy"
          sizes="203px"
          className="object-contain p-2 sm:p-2.5"
        />
        {overlay}
      </div>
      <p className="mt-1.5 line-clamp-1 text-[11px] font-semibold text-foreground sm:mt-2 sm:text-xs">
        {product.name}
      </p>
      <p className="flex items-baseline gap-1 overflow-hidden whitespace-nowrap text-xs font-bold text-primary sm:text-sm">
        {pricesVary && <span className="text-[10px] font-normal text-muted-foreground">Desde</span>}
        <span>{formatCurrency(fromPrice)}</span>
        {strikePrice ? (
          <span className="min-w-0 truncate text-[10px] font-normal text-muted-foreground line-through">
            {formatCurrency(strikePrice)}
          </span>
        ) : null}
      </p>
    </>
  );

  if (onSelect) {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-label={`Editar ${product.name}`}
        className={cardClass}
      >
        {content}
      </button>
    );
  }

  return (
    <Link
      href={`/productos/${product.id}`}
      draggable={draggable}
      className={cardClass}
    >
      {content}
    </Link>
  );
}
