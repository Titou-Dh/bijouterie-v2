import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface SaleForPDF {
  id: string;
  createdAt: string | Date;
  user: { name: string };
  totalAmount: number;
  items: {
    serialNumber: string;
    description: string;
    karat: string;
    weight: number;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[];
}

export function generateSaleReceipt(sale: SaleForPDF): jsPDF {
  const doc = new jsPDF();

  // Header
  doc.setFontSize(20);
  doc.setTextColor(212, 175, 55); // Gold color
  doc.text("Gestion Bijouterie", 105, 20, { align: "center" });

  doc.setFontSize(12);
  doc.setTextColor(100);
  doc.text("Recu de vente", 105, 30, { align: "center" });

  // Divider line
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(0.5);
  doc.line(14, 35, 196, 35);

  // Sale info
  doc.setFontSize(10);
  doc.setTextColor(0);
  doc.text(`N\u00b0 de vente: ${sale.id}`, 14, 45);
  doc.text(
    `Date: ${new Date(sale.createdAt).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })}`,
    14,
    52
  );
  doc.text(`Vendeur: ${sale.user.name}`, 14, 59);

  // Items table
  autoTable(doc, {
    startY: 70,
    head: [
      ["N\u00b0 Serie", "Description", "Carat", "Poids", "Qte", "Prix unit.", "Total"],
    ],
    body: sale.items.map((item) => [
      item.serialNumber,
      item.description,
      item.karat === "K9" ? "9K" : "18K",
      `${item.weight.toFixed(2)}g`,
      item.quantity.toString(),
      `${item.unitPrice.toFixed(3)} TND`,
      `${item.totalPrice.toFixed(3)} TND`,
    ]),
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: {
      fillColor: [212, 175, 55],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: { fillColor: [250, 248, 240] },
    foot: [
      [
        "",
        "",
        "",
        "",
        "",
        "Total:",
        `${sale.totalAmount.toFixed(3)} TND`,
      ],
    ],
    footStyles: {
      fillColor: [240, 240, 240],
      textColor: [0, 0, 0],
      fontStyle: "bold",
      fontSize: 10,
    },
  });

  // Footer
  const pageHeight = doc.internal.pageSize.height;
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(0.3);
  doc.line(14, pageHeight - 30, 196, pageHeight - 30);

  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.text("Merci pour votre achat!", 105, pageHeight - 22, {
    align: "center",
  });
  doc.text(
    "Gestion Bijouterie - Systeme de gestion interne",
    105,
    pageHeight - 16,
    { align: "center" }
  );

  return doc;
}
