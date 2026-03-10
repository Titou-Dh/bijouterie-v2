import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAuth } from "@/lib/auth-utils";
import { getSale } from "@/actions/sales";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { formatCurrency, formatDateTime, formatWeight } from "@/lib/utils";
import { SaleDetailActions } from "./sale-detail-actions";

export const metadata = { title: "Detail de la vente" };

interface SaleDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SaleDetailPage({ params }: SaleDetailPageProps) {
  await requireAuth();

  const { id } = await params;
  const result = await getSale(id);

  if (!result.success || !result.data) {
    notFound();
  }

  const sale = result.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Vente #${sale.id.slice(0, 8)}...`}
        description={`Enregistree le ${formatDateTime(sale.createdAt)}`}
      >
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/sales/history">
              <ArrowLeft className="h-4 w-4" />
              Historique
            </Link>
          </Button>
          <SaleDetailActions sale={{
            id: sale.id,
            createdAt: sale.createdAt,
            totalAmount: sale.totalAmount,
            user: { name: sale.user.name || sale.user.username },
            items: sale.items.map((item) => ({
              serialNumber: item.serialNumber,
              description: item.description,
              karat: item.karat,
              weight: item.weight,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
            })),
          }} />
        </div>
      </PageHeader>

      {/* Sale info */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">N&deg; de vente</p>
            <p className="font-mono text-sm font-medium mt-1">{sale.id}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Vendeur</p>
            <p className="font-medium mt-1">{sale.user.name || sale.user.username}</p>
            {sale.user.email && (
              <p className="text-xs text-muted-foreground">{sale.user.email}</p>
            )}
          </CardContent>
        </Card>
        <Card className="border-gold/30">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total</p>
            <p className="text-2xl font-bold text-gold mt-1">
              {formatCurrency(sale.totalAmount)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Items table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Articles ({sale.items.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>N&deg; Serie</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Carat</TableHead>
                <TableHead className="text-right">Poids</TableHead>
                <TableHead className="text-right">Quantite</TableHead>
                <TableHead className="text-right">Prix unitaire</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sale.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono text-xs">
                    {item.serialNumber}
                  </TableCell>
                  <TableCell>{item.description}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {item.karat === "K9" ? "9K" : "18K"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {formatWeight(item.weight)}
                  </TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(item.unitPrice)}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(item.totalPrice)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={6} className="text-right font-semibold">
                  Total general
                </TableCell>
                <TableCell className="text-right text-lg font-bold text-gold">
                  {formatCurrency(sale.totalAmount)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
