"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  deleteProduct,
  getProductConversationCount,
  toggleProductFlag,
  updateProductCategory,
  updateProductName,
  updateProductPrice,
  updateProductSku,
  updateProductStock,
  type ActionResult,
} from "@/actions/product-actions";
import type { ProductDTO } from "@/types/product";

type CategoryOption = { id: string; name: string; slug: string };

/** Lo que el editor puede cambiar de un producto, en el mismo formato que usa la vista para mostrarlo. */
export type ProductPatch = Partial<
  Pick<ProductDTO, "name" | "price" | "stock" | "sku" | "isActive" | "isFeatured" | "isOnSale">
> & { category?: CategoryOption };

const selectClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40";

/**
 * Editor rápido de un producto, pensado para abrirse desde la casilla de la
 * vista "como en la página". Cambia nombre, precio, stock, SKU, categoría y los
 * interruptores (activo, destacado, oferta) con las mismas acciones que usa la
 * tabla. La edición completa (foto, descripción, marca, variantes) sigue en la
 * pantalla de edición de siempre.
 */
export function ProductQuickEditDialog({
  product,
  categories,
  onClose,
  onSaved,
  onDeleted,
}: {
  product: ProductDTO | null;
  categories: CategoryOption[];
  onClose: () => void;
  onSaved: (id: string, patch: ProductPatch) => void;
  onDeleted: (id: string) => void;
}) {
  return (
    <Dialog open={Boolean(product)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        {product && (
          <EditForm
            // Reinicia el formulario cuando se abre otro producto.
            key={product.id}
            product={product}
            categories={categories}
            onClose={onClose}
            onSaved={onSaved}
            onDeleted={onDeleted}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EditForm({
  product,
  categories,
  onClose,
  onSaved,
  onDeleted,
}: {
  product: ProductDTO;
  categories: CategoryOption[];
  onClose: () => void;
  onSaved: (id: string, patch: ProductPatch) => void;
  onDeleted: (id: string) => void;
}) {
  const [name, setName] = React.useState(product.name);
  const [price, setPrice] = React.useState(String(product.price));
  const [stock, setStock] = React.useState(String(product.stock));
  const [sku, setSku] = React.useState(product.sku);
  const [categoryId, setCategoryId] = React.useState(product.category.id);
  const [isActive, setIsActive] = React.useState(product.isActive);
  const [isFeatured, setIsFeatured] = React.useState(product.isFeatured);
  const [isOnSale, setIsOnSale] = React.useState(product.isOnSale);
  const [saving, setSaving] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [conversationCount, setConversationCount] = React.useState(0);

  const priceNumber = Number(price.replace(",", "."));
  const stockNumber = Number(stock);
  const priceInvalid = price.trim() === "" || !Number.isFinite(priceNumber) || priceNumber < 0;
  const stockInvalid = stock.trim() === "" || !Number.isFinite(stockNumber) || stockNumber < 0;
  const nameInvalid = name.trim().length === 0;
  const skuInvalid = sku.trim().length === 0;
  const invalid = priceInvalid || stockInvalid || nameInvalid || skuInvalid;

  const save = async () => {
    if (invalid || saving) return;
    setSaving(true);

    const patch: ProductPatch = {};
    // Cada cambio usa su propia acción; se detiene en el primer error para no
    // dejar el producto a medio guardar sin avisar.
    const steps: { run: () => Promise<ActionResult>; apply: () => void }[] = [];

    if (name.trim() !== product.name)
      steps.push({ run: () => updateProductName(product.id, name.trim()), apply: () => (patch.name = name.trim()) });
    if (priceNumber !== product.price)
      steps.push({ run: () => updateProductPrice(product.id, priceNumber), apply: () => (patch.price = priceNumber) });
    if (Math.trunc(stockNumber) !== product.stock)
      steps.push({
        run: () => updateProductStock(product.id, Math.trunc(stockNumber)),
        apply: () => (patch.stock = Math.trunc(stockNumber)),
      });
    if (sku.trim() !== product.sku)
      steps.push({ run: () => updateProductSku(product.id, sku.trim()), apply: () => (patch.sku = sku.trim()) });
    if (categoryId !== product.category.id)
      steps.push({
        run: () => updateProductCategory(product.id, categoryId),
        apply: () => {
          const c = categories.find((x) => x.id === categoryId);
          if (c) patch.category = c;
        },
      });
    const flags = [
      ["isActive", isActive, product.isActive],
      ["isFeatured", isFeatured, product.isFeatured],
      ["isOnSale", isOnSale, product.isOnSale],
    ] as const;
    for (const [flag, value, current] of flags) {
      if (value !== current) steps.push({ run: () => toggleProductFlag(product.id, flag, value), apply: () => (patch[flag] = value) });
    }

    if (steps.length === 0) {
      setSaving(false);
      onClose();
      return;
    }

    let failed: string | null = null;
    for (const step of steps) {
      const result = await step.run();
      if (!result.success) {
        failed = result.message;
        break;
      }
      step.apply();
    }
    setSaving(false);

    if (Object.keys(patch).length > 0) onSaved(product.id, patch);
    if (failed) {
      toast.error(failed);
      return;
    }
    toast.success("Producto actualizado");
    onClose();
  };

  const askDelete = async () => {
    setConfirmDelete(true);
    try {
      setConversationCount(await getProductConversationCount(product.id));
    } catch {
      // Solo sirve para el aviso: el borrado vuelve a chequearlo en el servidor.
    }
  };

  const doDelete = async () => {
    setSaving(true);
    const result = await deleteProduct(product.id, { deleteConversations: conversationCount > 0 });
    setSaving(false);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    onDeleted(product.id);
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Pencil className="h-4 w-4" />
          Editar producto
        </DialogTitle>
        <DialogDescription>
          Los cambios se ven al instante en la página. Para cambiar la foto, la descripción o la marca usá la edición completa.
        </DialogDescription>
      </DialogHeader>

      <div className="flex gap-4">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-white">
          <Image src={product.imageUrl} alt={product.name} fill sizes="96px" className="object-contain p-2" />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor="qe-name">Título</Label>
          <Input id="qe-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={nameInvalid} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="qe-price">Precio ($)</Label>
          <Input
            id="qe-price"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            aria-invalid={priceInvalid}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="qe-stock">Stock</Label>
          <Input
            id="qe-stock"
            inputMode="numeric"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            aria-invalid={stockInvalid}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="qe-sku">SKU</Label>
          <Input id="qe-sku" value={sku} onChange={(e) => setSku(e.target.value)} aria-invalid={skuInvalid} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="qe-category">Categoría</Label>
          <select id="qe-category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={selectClass}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-md bg-muted/40 px-3 py-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Switch checked={isActive} onCheckedChange={setIsActive} />
          Activo (visible en la página)
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
          Destacado
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Switch checked={isOnSale} onCheckedChange={setIsOnSale} />
          Oferta
        </label>
      </div>

      {confirmDelete ? (
        <div className="space-y-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <p>
            ¿Seguro que querés eliminar &quot;{product.name}&quot;? Esta acción no se puede deshacer.
            {conversationCount > 0 && (
              <>
                {" "}
                Tiene <strong>{conversationCount} consulta{conversationCount === 1 ? "" : "s"}</strong> que también se{" "}
                {conversationCount === 1 ? "borrará" : "borrarán"}.
              </>
            )}
          </p>
          <div className="flex gap-2">
            <Button variant="destructive" size="sm" onClick={doDelete} disabled={saving}>
              Sí, eliminar
            </Button>
            <Button variant="outline" size="sm" onClick={() => setConfirmDelete(false)} disabled={saving}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <DialogFooter className="gap-2 sm:justify-between">
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href={`/admin/products/${product.id}/edit`} className="gap-2">
                <ExternalLink className="h-4 w-4" />
                Edición completa
              </Link>
            </Button>
            <Button variant="ghost" className="gap-2 text-destructive hover:text-destructive" onClick={askDelete}>
              <Trash2 className="h-4 w-4" />
              Eliminar
            </Button>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={invalid || saving}>
              {saving ? "Guardando..." : "Guardar"}
            </Button>
          </div>
        </DialogFooter>
      )}
    </>
  );
}
