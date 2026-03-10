"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  Edit,
  Trash2,
  Archive,
  QrCode,
  Package,
} from "lucide-react";
import toast from "react-hot-toast";
import QRCode from "qrcode";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatWeight, formatDate } from "@/lib/utils";
import { deleteProduct, archiveProduct } from "@/actions/inventory";

interface Product {
  id: string;
  serialNumber: string;
  description: string;
  quantity: number;
  purchasePrice: number;
  salePrice: number | null;
  weight: number;
  karat: string;
  imageUrl: string | null;
  lowStockThreshold: number;
  archived: boolean;
  archivedAt: Date | null;
  categoryId: string;
  category?: { id: string; name: string };
  createdAt: Date;
  updatedAt: Date;
}

interface ProductDetailProps {
  product: Product;
}

export function ProductDetail({ product }: ProductDetailProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [generatingQr, setGeneratingQr] = useState(false);

  const getStatusBadge = () => {
    if (product.quantity === 0) {
      return <Badge variant="destructive">Rupture de stock</Badge>;
    }
    if (product.quantity <= product.lowStockThreshold) {
      return <Badge variant="warning">Stock bas</Badge>;
    }
    return <Badge variant="success">En stock</Badge>;
  };

  const handleDelete = async () => {
    try {
      const result = await deleteProduct(product.id);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Produit supprime avec succes");
        router.push("/inventory");
      }
    } catch {
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleArchive = async () => {
    try {
      const result = await archiveProduct(product.id);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Produit archive avec succes");
        startTransition(() => router.refresh());
      }
    } catch {
      toast.error("Erreur lors de l'archivage");
    }
  };

  const generateQRCode = async () => {
    setGeneratingQr(true);
    try {
      const qrData = JSON.stringify({
        id: product.id,
        serial: product.serialNumber,
        description: product.description,
        karat: product.karat,
        weight: product.weight,
      });
      const url = await QRCode.toDataURL(qrData, {
        width: 256,
        margin: 2,
        color: { dark: "#000000", light: "#ffffff" },
      });
      setQrCodeUrl(url);
    } catch {
      toast.error("Erreur lors de la generation du QR code");
    } finally {
      setGeneratingQr(false);
    }
  };

  const downloadQRCode = () => {
    if (!qrCodeUrl) return;
    const link = document.createElement("a");
    link.href = qrCodeUrl;
    link.download = `qr_${product.serialNumber}.png`;
    link.click();
  };

  return (
    <div>
      <PageHeader
        title="Detail du produit"
        description={product.serialNumber}
      >
        <Link
          href="/inventory"
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour
        </Link>
        <Link
          href={`/inventory/${product.id}/edit`}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent transition-colors"
        >
          <Edit className="h-4 w-4" />
          Modifier
        </Link>
        {!product.archived && (
          <button
            onClick={() => setArchiveDialogOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent transition-colors"
          >
            <Archive className="h-4 w-4" />
            Archiver
          </button>
        )}
        <button
          onClick={() => setDeleteDialogOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-destructive/30 px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
          Supprimer
        </button>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border bg-card p-6">
            <div className="flex items-start justify-between mb-4">
              <h2 className="text-lg font-semibold">Informations generales</h2>
              {getStatusBadge()}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm text-muted-foreground">Numero de serie</p>
                <p className="font-mono text-sm mt-1">{product.serialNumber}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Categorie</p>
                <p className="mt-1">{product.category?.name || "—"}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-sm text-muted-foreground">Description</p>
                <p className="mt-1">{product.description}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Carat</p>
                <div className="mt-1">
                  <Badge variant="outline">{product.karat}</Badge>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Poids</p>
                <p className="mt-1 tabular-nums">{formatWeight(product.weight)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-6">
            <h2 className="text-lg font-semibold mb-4">Stock et tarification</h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">Quantite</p>
                <p className="text-2xl font-bold mt-1 tabular-nums">
                  {product.quantity}
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">Seuil d&apos;alerte</p>
                <p className="text-2xl font-bold mt-1 tabular-nums">
                  {product.lowStockThreshold}
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">Prix d&apos;achat</p>
                <p className="text-2xl font-bold mt-1 tabular-nums">
                  {formatCurrency(product.purchasePrice)}
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">Prix de vente</p>
                <p className="text-2xl font-bold mt-1 tabular-nums">
                  {product.salePrice
                    ? formatCurrency(product.salePrice)
                    : "—"}
                </p>
              </div>
            </div>

            {product.salePrice && product.salePrice > product.purchasePrice && (
              <div className="mt-4 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900 p-3">
                <p className="text-sm text-green-700 dark:text-green-400">
                  Marge :{" "}
                  <span className="font-semibold">
                    {formatCurrency(product.salePrice - product.purchasePrice)}
                  </span>{" "}
                  (
                  {(
                    ((product.salePrice - product.purchasePrice) /
                      product.purchasePrice) *
                    100
                  ).toFixed(1)}
                  %)
                </p>
              </div>
            )}
          </div>

          <div className="rounded-xl border bg-card p-6">
            <h2 className="text-lg font-semibold mb-4">Dates</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm text-muted-foreground">Date de creation</p>
                <p className="mt-1">{formatDate(product.createdAt)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Derniere modification
                </p>
                <p className="mt-1">{formatDate(product.updatedAt)}</p>
              </div>
              {product.archived && product.archivedAt && (
                <div>
                  <p className="text-sm text-muted-foreground">
                    Date d&apos;archivage
                  </p>
                  <p className="mt-1">{formatDate(product.archivedAt)}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Product Image */}
          <div className="rounded-xl border bg-card p-6">
            <h2 className="text-lg font-semibold mb-4">Image</h2>
            {product.imageUrl ? (
              <div className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                <Image
                  src={product.imageUrl}
                  alt={product.description}
                  fill
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="flex aspect-square items-center justify-center rounded-lg bg-muted">
                <Package className="h-12 w-12 text-muted-foreground" />
              </div>
            )}
          </div>

          {/* QR Code */}
          <div className="rounded-xl border bg-card p-6">
            <h2 className="text-lg font-semibold mb-4">QR Code</h2>
            {qrCodeUrl ? (
              <div className="space-y-3">
                <div className="flex justify-center">
                  <img
                    src={qrCodeUrl}
                    alt="QR Code"
                    className="rounded-lg border"
                    width={200}
                    height={200}
                  />
                </div>
                <button
                  onClick={downloadQRCode}
                  className="w-full rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent transition-colors"
                >
                  Telecharger le QR code
                </button>
              </div>
            ) : (
              <button
                onClick={generateQRCode}
                disabled={generatingQr}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50"
              >
                <QrCode className="h-4 w-4" />
                {generatingQr ? "Generation..." : "Generer le QR code"}
              </button>
            )}
          </div>

          {/* Status */}
          {product.archived && (
            <div className="rounded-xl border border-yellow-200 dark:border-yellow-900 bg-yellow-50 dark:bg-yellow-950/20 p-4">
              <div className="flex items-center gap-2">
                <Archive className="h-5 w-5 text-yellow-600 dark:text-yellow-500" />
                <p className="text-sm font-medium text-yellow-800 dark:text-yellow-400">
                  Ce produit est archive
                </p>
              </div>
              {product.archivedAt && (
                <p className="text-sm text-yellow-700 dark:text-yellow-500 mt-1">
                  Archive le {formatDate(product.archivedAt)}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Confirm Dialogs */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title="Supprimer le produit"
        description={`Etes-vous sur de vouloir supprimer "${product.description}" (${product.serialNumber}) ? Cette action est irreversible.`}
        confirmText="Supprimer"
        variant="danger"
      />

      <ConfirmDialog
        open={archiveDialogOpen}
        onClose={() => setArchiveDialogOpen(false)}
        onConfirm={handleArchive}
        title="Archiver le produit"
        description={`Etes-vous sur de vouloir archiver "${product.description}" (${product.serialNumber}) ?`}
        confirmText="Archiver"
      />
    </div>
  );
}
