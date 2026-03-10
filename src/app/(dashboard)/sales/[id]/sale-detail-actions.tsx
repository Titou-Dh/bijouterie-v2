"use client";

import { useCallback } from "react";
import { FileText } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { generateSaleReceipt } from "@/lib/pdf";

interface SaleDetailActionsProps {
  sale: {
    id: string;
    createdAt: string | Date;
    totalAmount: number;
    user: { name: string };
    items: {
      serialNumber: string;
      description: string;
      karat: string;
      weight: number;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
    }[];
  };
}

export function SaleDetailActions({ sale }: SaleDetailActionsProps) {
  const handleGenerateReceipt = useCallback(() => {
    try {
      const doc = generateSaleReceipt(sale);
      doc.save(`recu-vente-${sale.id}.pdf`);
      toast.success("Recu genere avec succes");
    } catch {
      toast.error("Erreur lors de la generation du recu");
    }
  }, [sale]);

  return (
    <Button onClick={handleGenerateReceipt} variant="outline">
      <FileText className="h-4 w-4" />
      Generer le recu
    </Button>
  );
}
