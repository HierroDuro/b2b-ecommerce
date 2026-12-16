"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil, Search, SearchX, Star, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { ProductQuickEditDialog, type ProductPatch } from "@/components/admin/product-quick-edit-dialog";
import { CompactProductCard } from "@/components/products/product-card-compact";
import { COMPACT_GRID_CLASS } from "@/lib/compact-card";
import { productSearchScore } from "@/lib/fuzzy-search";
import { cn } from "@/lib/utils";
import type { ProductDTO } from "@/types/product";

type CategoryOption = { id: string; name: string; slug: string };
type StatusFilter = "all" | "active" | "inactive" | "no-stock";

/** Mismo orden que la portada: estas categorías van primero; el resto, alfabético. */
const FIRST_SLUGS = ["auriculares", "teclados", "mouses", "parlantes"];

const selectClass =
  "h-10 w-full min-w-0 max-w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40 sm:w-auto sm:max-w-[20rem]";

/** Orden dentro de cada categoría: igual que la página (ofertas, destacados, más nuevos,
 * y los agotados al final); lo inactivo va después de todo, porque en la página no se ve. */
function sortLikeStorefront(items: ProductDTO[]): ProductDTO[] {
  const byRecency = (a: ProductDTO, b: ProductDTO) =>
    Number(b.isOnSale) - Number(a.isOnSale) ||
    Number(b.isFeatured) - Number(a.isFeatured) ||
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  const active = items.filter((p) => p.isActive).sort(byRecency);
  const inactive = items.filter((p) => !p.isActive).sort(byRecency);
  const inStock = active.filter((p) => p.stock > 0);
  const outOfStock = active.filter((p) => p.stock <= 0);
  return [...inStock, ...outOfStock, ...inactive];
}

/**
 * Vista "como en la página" del admin: las mismas casillas, del mismo tamaño y
 * agrupadas por categoría igual que la portada, pero cada una se abre en un
 * editor para cambiar precio, título, stock, categoría, etc. Muestra también
 * los productos inactivos (atenuados), que la página no muestra.
 */
export function ProductCatalogView({
  products,
  categories,
}: {
  products: ProductDTO[];
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  // Cambios ya guardados, aplicados encima de `products` al instante (antes de que
  // router.refresh() traiga los datos nuevos del servidor).
  const [overrides, setOverrides] = React.useState<Record<string, ProductPatch>>({});
  const [deleted, setDeleted] = React.useState<Set<string>>(new Set());

  const current = React.useMemo(
    () =>
      products
        .filter((p) => !deleted.has(p.id))
        .map((p) => ({ ...p, ...overrides[p.id] }) as ProductDTO),
    [products, overrides, deleted],
  );

  const visible = React.useMemo(() => {
    let list = current;
    if (categoryFilter !== "all") list = list.filter((p) => p.category.id === categoryFilter);
    if (statusFilter === "active") list = list.filter((p) => p.isActive);
    if (statusFilter === "inactive") list = list.filter((p) => !p.isActive);
    if (statusFilter === "no-stock") list = list.filter((p) => p.stock <= 0);
    if (search.trim()) list = list.filter((p) => productSearchScore(search, p) > 0);
    return list;
  }, [current, categoryFilter, statusFilter, search]);

  const sections = React.useMemo(() => {
    const byCategory = new Map<string, { category: CategoryOption; products: ProductDTO[] }>();
    for (const p of visible) {
      const entry = byCategory.get(p.category.id) ?? { category: p.category, products: [] };
      entry.products.push(p);
      byCategory.set(p.category.id, entry);
    }
    const rank = (slug: string) => {
      const i = FIRST_SLUGS.indexOf(slug);
      return i === -1 ? FIRST_SLUGS.length : i;
    };
    return [...byCategory.values()]
      .sort((a, b) => rank(a.category.slug) - rank(b.category.slug) || a.category.name.localeCompare(b.category.name, "es"))
      .map((s) => ({ ...s, products: sortLikeStorefront(s.products) }));
  }, [visible]);

  const editing = editingId ? (current.find((p) => p.id === editingId) ?? null) : null;
  const filtering = search.trim() !== "" || categoryFilter !== "all" || statusFilter !== "all";

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, SKU o marca..."
            aria-label="Buscar productos"
            className="pl-9 pr-9"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filtrar por categoría"
          className={selectClass}
        >
          <option value="all">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          aria-label="Filtrar por estado"
          className={selectClass}
        >
          <option value="all">Todos</option>
          <option value="active">Solo activos</option>
          <option value="inactive">Solo inactivos</option>
          <option value="no-stock">Sin stock</option>
        </select>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{visible.length}</span>{" "}
          {filtering ? `de ${current.length} productos` : "productos"}
        </p>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <SearchX className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">No encontramos productos</p>
          <p className="max-w-sm text-sm text-muted-foreground">Probá con otro nombre, SKU, marca o filtro.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {sections.map((section) => (
            <section key={section.category.id} className="space-y-4">
              <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-foreground">
                <span
                  aria-hidden
                  className="h-6 w-1.5 rounded-full bg-gradient-to-b from-[hsl(var(--aurora-1))] to-[hsl(var(--aurora-2))]"
                />
                {section.category.name}
                <span className="text-sm font-normal text-muted-foreground">({section.products.length})</span>
              </h2>
              <div className={COMPACT_GRID_CLASS}>
                {section.products.map((product) => (
                  <CompactProductCard
                    key={product.id}
                    product={product}
                    className="group"
                    dimmed={!product.isActive}
                    onSelect={() => setEditingId(product.id)}
                    overlay={<AdminOverlay product={product} />}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <ProductQuickEditDialog
        product={editing}
        categories={categories}
        onClose={() => setEditingId(null)}
        onSaved={(id, patch) => {
          setOverrides((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
          router.refresh();
        }}
        onDeleted={(id) => {
          setDeleted((prev) => new Set(prev).add(id));
          router.refresh();
        }}
      />
    </>
  );
}

/** Datos que la página no muestra y que el admin necesita ver de un vistazo. */
function AdminOverlay({ product }: { product: ProductDTO }) {
  return (
    <>
      <span
        className={cn(
          "absolute bottom-1 left-1 z-10 rounded-full px-1.5 py-0.5 text-[9px] font-semibold leading-none text-white shadow-soft sm:text-[10px]",
          product.stock <= 0 ? "bg-destructive" : "bg-slate-800/85",
        )}
      >
        Stock {product.stock}
      </span>
      {(product.isFeatured || !product.isActive) && (
        <div className="absolute right-1 top-1 z-10 flex flex-col items-end gap-0.5">
          {product.isFeatured && (
            <span className="flex items-center gap-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-white shadow-soft sm:text-[10px]">
              <Star className="h-2 w-2 fill-current" />
              Dest.
            </span>
          )}
          {!product.isActive && (
            <span className="rounded-full bg-slate-500 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-white shadow-soft sm:text-[10px]">
              Inactivo
            </span>
          )}
        </div>
      )}
      <span className="absolute bottom-1 right-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-soft transition-opacity group-hover:opacity-100">
        <Pencil className="h-3 w-3" />
      </span>
    </>
  );
}
