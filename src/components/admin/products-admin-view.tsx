"use client";

import * as React from "react";
import { LayoutGrid, Table2 } from "lucide-react";

import { ProductCatalogView } from "@/components/admin/product-catalog-view";
import { ProductTable } from "@/components/admin/product-table";
import { cn } from "@/lib/utils";
import type { ProductDTO } from "@/types/product";

type View = "catalog" | "table";

const STORAGE_KEY = "admin-products-view";

/**
 * Pantalla de productos del admin con dos vistas: "Como en la página" (la
 * principal: las mismas casillas que ve el cliente, editables) y "Tabla" (la de
 * siempre, útil para revisar o cambiar muchos productos seguidos). Recuerda la
 * última que usaste en este navegador.
 */
export function ProductsAdminView({
  products,
  categories,
}: {
  products: ProductDTO[];
  categories: { id: string; name: string; slug: string }[];
}) {
  const [view, setView] = React.useState<View>("catalog");

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "table" || saved === "catalog") setView(saved);
    } catch {
      // Sin almacenamiento: se queda con la vista principal.
    }
  }, []);

  const choose = (next: View) => {
    setView(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // No pasa nada si no se puede recordar.
    }
  };

  const tab = (value: View, label: string, Icon: typeof LayoutGrid) => (
    <button
      type="button"
      role="tab"
      aria-selected={view === value}
      onClick={() => choose(value)}
      className={cn(
        "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
        view === value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );

  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Vista de productos" className="inline-flex rounded-lg bg-muted p-1">
        {tab("catalog", "Como en la página", LayoutGrid)}
        {tab("table", "Tabla", Table2)}
      </div>
      {view === "catalog" ? (
        <ProductCatalogView products={products} categories={categories} />
      ) : (
        <ProductTable products={products} categories={categories} />
      )}
    </div>
  );
}
