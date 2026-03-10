/**
 * prisma/seed.ts — Comprehensive demo seed for Gestion Bijouterie
 *
 * Covers every table:  User, Category, Product, Sale, SaleItem,
 *                      DamagedItem, PasswordResetToken, AuditLog
 *
 * Demo credentials:
 *   Admin    → admin@bijouterie.fr  /  admin123
 *   Employee → sophie@bijouterie.fr /  user123
 *   Employee → lucas@bijouterie.fr  /  user123
 */

import { PrismaClient, Karat } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Add `days` calendar days to a date, optionally set hour */
function daysAgo(n: number, hour = 10, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, minute, 0, 0);
  return d;
}

/** Pick a pseudo-random element given a deterministic weight */
function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log("\n🌱  Starting seed…\n");

  // ── 0. Wipe existing data (ordered by FK dependency) ─────────────────────
  await prisma.auditLog.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.saleItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.damagedItem.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
  console.log("🗑   Existing data cleared");

  // ── 1. Users ──────────────────────────────────────────────────────────────
  const [hAdmin, hUser] = await Promise.all([
    bcrypt.hash("admin123", 10),
    bcrypt.hash("user123", 10),
  ]);

  const admin = await prisma.user.create({
    data: {
      username: "admin",
      email: "admin@bijouterie.fr",
      name: "Marie Dupont",
      hashedPassword: hAdmin,
      role: "ADMIN",
      active: true,
    },
  });

  const sophie = await prisma.user.create({
    data: {
      username: "sophie",
      email: "sophie@bijouterie.fr",
      name: "Sophie Martin",
      hashedPassword: hUser,
      role: "USER",
      active: true,
    },
  });

  const lucas = await prisma.user.create({
    data: {
      username: "lucas",
      email: "lucas@bijouterie.fr",
      name: "Lucas Bernard",
      hashedPassword: hUser,
      role: "USER",
      active: true,
    },
  });

  // Inactive user (shows in user management demo)
  const inactive = await prisma.user.create({
    data: {
      username: "camille",
      email: "camille@bijouterie.fr",
      name: "Camille Rousseau",
      hashedPassword: hUser,
      role: "USER",
      active: false,
    },
  });

  const employees = [sophie, lucas];
  console.log("✅  4 users created");

  // ── 2. Categories ─────────────────────────────────────────────────────────
  const [
    catBagues,
    catColliers,
    catBracelets,
    catBoucles,
    catPendentifs,
    catMontres,
    catParures,
  ] = await Promise.all([
    prisma.category.create({ data: { name: "Bagues",          description: "Bagues en or 9K et 18K" } }),
    prisma.category.create({ data: { name: "Colliers",        description: "Colliers et chaînes en or" } }),
    prisma.category.create({ data: { name: "Bracelets",       description: "Bracelets en or massif" } }),
    prisma.category.create({ data: { name: "Boucles d'oreilles", description: "Boucles d'oreilles en or" } }),
    prisma.category.create({ data: { name: "Pendentifs",      description: "Pendentifs et médaillons" } }),
    prisma.category.create({ data: { name: "Montres",         description: "Montres en or 9K et 18K" } }),
    prisma.category.create({ data: { name: "Parures",         description: "Ensembles collier + boucles assortis" } }),
  ]);
  console.log("✅  7 categories created");

  // ── 3. Products ───────────────────────────────────────────────────────────
  // Mix of active (normal), low-stock, and archived products
  type ProductData = {
    serialNumber: string;
    description: string;
    quantity: number;
    purchasePrice: number;
    salePrice: number;
    weight: number;
    karat: Karat;
    categoryId: string;
    lowStockThreshold: number;
    archived?: boolean;
    archivedAt?: Date;
  };

  const productDefs: ProductData[] = [
    // ── Bagues (K18 & K9) ──────────────────────────────────────────────────
    { serialNumber: "BIJ-001-BAGUE", description: "Bague solitaire diamant 0.50ct",    quantity: 8,  purchasePrice: 450,  salePrice: 890,  weight: 3.2,  karat: "K18", categoryId: catBagues.id,    lowStockThreshold: 3 },
    { serialNumber: "BIJ-002-BAGUE", description: "Alliance or jaune lisse classique", quantity: 15, purchasePrice: 180,  salePrice: 350,  weight: 4.1,  karat: "K18", categoryId: catBagues.id,    lowStockThreshold: 5 },
    { serialNumber: "BIJ-003-BAGUE", description: "Bague chevalière homme gravée",     quantity: 6,  purchasePrice: 220,  salePrice: 420,  weight: 8.5,  karat: "K9",  categoryId: catBagues.id,    lowStockThreshold: 2 },
    { serialNumber: "BIJ-004-BAGUE", description: "Bague trilogy 3 diamants",          quantity: 3,  purchasePrice: 680,  salePrice: 1350, weight: 4.0,  karat: "K18", categoryId: catBagues.id,    lowStockThreshold: 2 },
    { serialNumber: "BIJ-005-BAGUE", description: "Bague éternité zirconiums",         quantity: 2,  purchasePrice: 95,   salePrice: 185,  weight: 2.1,  karat: "K9",  categoryId: catBagues.id,    lowStockThreshold: 3 },  // low-stock
    { serialNumber: "BIJ-006-BAGUE", description: "Bague bandeau diamants pavage",     quantity: 4,  purchasePrice: 560,  salePrice: 1100, weight: 3.8,  karat: "K18", categoryId: catBagues.id,    lowStockThreshold: 2 },
    // ── Colliers ───────────────────────────────────────────────────────────
    { serialNumber: "BIJ-007-COLL",  description: "Chaîne forçat 50cm or jaune",       quantity: 20, purchasePrice: 95,   salePrice: 185,  weight: 5.0,  karat: "K18", categoryId: catColliers.id,  lowStockThreshold: 5 },
    { serialNumber: "BIJ-008-COLL",  description: "Collier maille palmier 45cm",       quantity: 12, purchasePrice: 320,  salePrice: 620,  weight: 12.5, karat: "K18", categoryId: catColliers.id,  lowStockThreshold: 3 },
    { serialNumber: "BIJ-009-COLL",  description: "Chaîne torsade 45cm 9K",            quantity: 2,  purchasePrice: 75,   salePrice: 145,  weight: 3.8,  karat: "K9",  categoryId: catColliers.id,  lowStockThreshold: 3 },  // low-stock
    { serialNumber: "BIJ-010-COLL",  description: "Collier rivière 17 diamants",       quantity: 1,  purchasePrice: 1800, salePrice: 3500, weight: 9.2,  karat: "K18", categoryId: catColliers.id,  lowStockThreshold: 1 },  // low-stock
    // ── Bracelets ──────────────────────────────────────────────────────────
    { serialNumber: "BIJ-011-BRAC",  description: "Bracelet maille gourmette 19cm",    quantity: 10, purchasePrice: 280,  salePrice: 540,  weight: 15.0, karat: "K18", categoryId: catBracelets.id, lowStockThreshold: 3 },
    { serialNumber: "BIJ-012-BRAC",  description: "Bracelet jonc rigide ciselé 9K",    quantity: 7,  purchasePrice: 150,  salePrice: 290,  weight: 8.0,  karat: "K9",  categoryId: catBracelets.id, lowStockThreshold: 2 },
    { serialNumber: "BIJ-013-BRAC",  description: "Bracelet rivière 9 diamants",       quantity: 2,  purchasePrice: 1200, salePrice: 2400, weight: 10.2, karat: "K18", categoryId: catBracelets.id, lowStockThreshold: 1 },
    // ── Boucles d'oreilles ─────────────────────────────────────────────────
    { serialNumber: "BIJ-014-BO",    description: "Créoles rondes 30mm 18K",           quantity: 18, purchasePrice: 85,   salePrice: 165,  weight: 3.5,  karat: "K18", categoryId: catBoucles.id,   lowStockThreshold: 5 },
    { serialNumber: "BIJ-015-BO",    description: "Puces solitaire diamant 0.10ct",    quantity: 12, purchasePrice: 200,  salePrice: 395,  weight: 1.8,  karat: "K18", categoryId: catBoucles.id,   lowStockThreshold: 3 },
    { serialNumber: "BIJ-016-BO",    description: "Pendantes en goutte perle 9K",      quantity: 5,  purchasePrice: 120,  salePrice: 235,  weight: 2.5,  karat: "K9",  categoryId: catBoucles.id,   lowStockThreshold: 2 },
    // ── Pendentifs ─────────────────────────────────────────────────────────
    { serialNumber: "BIJ-017-PEND",  description: "Pendentif cœur or jaune 18K",       quantity: 14, purchasePrice: 65,   salePrice: 125,  weight: 1.5,  karat: "K18", categoryId: catPendentifs.id, lowStockThreshold: 4 },
    { serialNumber: "BIJ-018-PEND",  description: "Médaillon ovale gravable 18K",      quantity: 9,  purchasePrice: 110,  salePrice: 215,  weight: 4.2,  karat: "K18", categoryId: catPendentifs.id, lowStockThreshold: 3 },
    { serialNumber: "BIJ-019-PEND",  description: "Pendentif croix diamant 9K",        quantity: 3,  purchasePrice: 145,  salePrice: 280,  weight: 2.8,  karat: "K9",  categoryId: catPendentifs.id, lowStockThreshold: 2 },
    // ── Montres ────────────────────────────────────────────────────────────
    { serialNumber: "BIJ-020-MONT",  description: "Montre dame bracelet or 18K",       quantity: 4,  purchasePrice: 580,  salePrice: 1150, weight: 28.0, karat: "K18", categoryId: catMontres.id,   lowStockThreshold: 2 },
    { serialNumber: "BIJ-021-MONT",  description: "Montre homme boîtier or 9K",        quantity: 3,  purchasePrice: 350,  salePrice: 680,  weight: 35.0, karat: "K9",  categoryId: catMontres.id,   lowStockThreshold: 1 },
    // ── Parures ────────────────────────────────────────────────────────────
    { serialNumber: "BIJ-022-PAR",   description: "Parure collier + boucles 18K",      quantity: 6,  purchasePrice: 420,  salePrice: 820,  weight: 12.0, karat: "K18", categoryId: catParures.id,   lowStockThreshold: 2 },
    { serialNumber: "BIJ-023-PAR",   description: "Parure 3 pièces or blanc 18K",      quantity: 2,  purchasePrice: 680,  salePrice: 1350, weight: 18.5, karat: "K18", categoryId: catParures.id,   lowStockThreshold: 1 },
    // ── Archived products (qty=0, archivedAt set) ──────────────────────────
    { serialNumber: "BIJ-024-ARCH",  description: "Ras-de-cou perles or (épuisé)",     quantity: 0,  purchasePrice: 250,  salePrice: 480,  weight: 8.0,  karat: "K18", categoryId: catColliers.id,  lowStockThreshold: 2, archived: true, archivedAt: daysAgo(8) },
    { serialNumber: "BIJ-025-ARCH",  description: "Bracelet souple 9K (épuisé)",       quantity: 0,  purchasePrice: 130,  salePrice: 250,  weight: 6.5,  karat: "K9",  categoryId: catBracelets.id, lowStockThreshold: 2, archived: true, archivedAt: daysAgo(15) },
    { serialNumber: "BIJ-026-ARCH",  description: "Chevalière homme 18K (épuisée)",    quantity: 0,  purchasePrice: 310,  salePrice: 600,  weight: 9.0,  karat: "K18", categoryId: catBagues.id,    lowStockThreshold: 1, archived: true, archivedAt: daysAgo(22) },
  ];

  const createdProducts = await prisma.$transaction(
    productDefs.map((p) => prisma.product.create({ data: p }))
  );

  // Index active (non-archived) products for sale generation
  const activeProducts = createdProducts.filter((p) => !p.archived);
  console.log(`✅  ${createdProducts.length} products created (${activeProducts.length} active, 3 archived)`);

  // ── 4. Sales — 90 days of deterministic data ──────────────────────────────
  // Sales schedule: 2-5 sales/day for last 90 days, with realistic patterns
  // Weekends busier, last 30 days busiest (Christmas effect for demo)
  const saleRecords: Array<{
    date: Date;
    userId: string;
    items: Array<{ product: typeof activeProducts[0]; qty: number; unitPrice: number }>;
  }> = [];

  const allCategories = [catBagues, catColliers, catBracelets, catBoucles, catPendentifs, catMontres, catParures];

  for (let day = 90; day >= 0; day--) {
    const d = new Date();
    d.setDate(d.getDate() - day);
    const dayOfWeek = d.getDay(); // 0=Sun … 6=Sat
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isRecent = day <= 30;

    // Number of sales for this day
    let numSales: number;
    if (day === 0) {
      numSales = 3; // Today: always 3 sales so dashboard KPIs are non-zero
    } else if (isWeekend && isRecent) {
      numSales = 5;
    } else if (isWeekend) {
      numSales = 3;
    } else if (isRecent) {
      numSales = 4;
    } else {
      numSales = 2;
    }

    for (let s = 0; s < numSales; s++) {
      // Deterministic "random" using day + sale index as seed
      const seed = day * 10 + s;
      const hour = 9 + (seed % 9);
      const minute = (seed * 7) % 60;
      const saleDate = new Date(d);
      saleDate.setHours(hour, minute, 0, 0);

      // Pick seller — alternate + weight toward sophie slightly
      const seller = pick(employees, seed + (seed % 3 === 0 ? 0 : 1));

      // 60% single-item sale, 40% two-item sale
      const numItems = seed % 5 === 0 ? 2 : 1;
      const items: typeof saleRecords[0]["items"] = [];

      for (let i = 0; i < numItems; i++) {
        const product = pick(activeProducts, seed + i * 13);
        const qty = product.quantity >= 3 && seed % 4 === 0 ? 2 : 1;
        const unitPrice = product.salePrice ?? product.purchasePrice * 1.85;
        items.push({ product, qty, unitPrice });
      }

      saleRecords.push({ date: saleDate, userId: seller.id, items });
    }
  }

  // Insert sales one by one to preserve createdAt
  let salesCount = 0;
  let saleItemsCount = 0;
  for (const s of saleRecords) {
    const totalAmount = s.items.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);
    const cat = allCategories.find((c) => c.id === s.items[0].product.categoryId);

    await prisma.sale.create({
      data: {
        totalAmount,
        userId: s.userId,
        createdAt: s.date,
        updatedAt: s.date,
        items: {
          create: s.items.map((it) => ({
            productId: it.product.id,
            quantity: it.qty,
            unitPrice: it.unitPrice,
            totalPrice: it.unitPrice * it.qty,
            serialNumber: it.product.serialNumber,
            description: it.product.description,
            karat: it.product.karat,
            weight: it.product.weight,
            categoryName: cat?.name ?? "Inconnu",
            createdAt: s.date,
          })),
        },
      },
    });
    salesCount++;
    saleItemsCount += s.items.length;
  }
  console.log(`✅  ${salesCount} sales / ${saleItemsCount} sale items created (90-day window)`);

  // ── 5. Damaged items — 12 records spread over 4 months ───────────────────
  const damagedDefs = [
    { description: "Bague solitaire fissurée lors du réglage de taille",       quantity: 1, purchasePrice: 450,  notes: "Fissure irréparable sur le chaton",                  userId: sophie.id,  daysBack: 2  },
    { description: "Bracelet maille cassée en vitrine lors manipulation",       quantity: 1, purchasePrice: 280,  notes: "Maille centrale rompue, retour fournisseur",          userId: lucas.id,   daysBack: 7  },
    { description: "Boucles d'oreilles — fermoirs défectueux",                  quantity: 2, purchasePrice: 85,   notes: "Fermoirs ne se ferment plus, invendables",             userId: admin.id,   daysBack: 12 },
    { description: "Collier forçat — chaîne tordue par client",                 quantity: 1, purchasePrice: 95,   notes: "Client a forcé le fermoir pendant essayage",           userId: sophie.id,  daysBack: 18 },
    { description: "Montre dame — verre rayé lors nettoyage",                   quantity: 1, purchasePrice: 580,  notes: "Rayures profondes, verre à remplacer (coût > valeur)", userId: lucas.id,   daysBack: 25 },
    { description: "Pendentif cœur — chaîne cassée",                            quantity: 1, purchasePrice: 65,   notes: "Chaîne soudure défectueuse — litige fournisseur",      userId: sophie.id,  daysBack: 33 },
    { description: "Chevalière déformée — mauvais calibre lors réglage",        quantity: 1, purchasePrice: 220,  notes: "Déformation impossible à corriger",                   userId: lucas.id,   daysBack: 45 },
    { description: "Parure 3 pièces — dorure écaillée",                         quantity: 1, purchasePrice: 420,  notes: "Défaut de fabrication, retour fournisseur accepté",    userId: admin.id,   daysBack: 52 },
    { description: "Boucles créoles — soudures lâches sur 3 paires",            quantity: 3, purchasePrice: 85,   notes: "Lot défectueux livraison octobre",                    userId: sophie.id,  daysBack: 60 },
    { description: "Bracelet jonc — fissure metal fatigué",                     quantity: 1, purchasePrice: 150,  notes: "Fatigue du métal constatée au contrôle qualité",      userId: lucas.id,   daysBack: 72 },
    { description: "Collier rivière —1 diamant manquant in vitrine",            quantity: 1, purchasePrice: 1800, notes: "Griffe desserrée, diamant 0.05ct perdu",              userId: admin.id,   daysBack: 80 },
    { description: "Alliance — gravure incorrecte par atelier",                  quantity: 1, purchasePrice: 180,  notes: "Erreur de gravure, bague invendable en état",         userId: sophie.id,  daysBack: 88 },
  ];

  await prisma.damagedItem.createMany({
    data: damagedDefs.map((d) => ({
      description: d.description,
      quantity: d.quantity,
      purchasePrice: d.purchasePrice,
      notes: d.notes,
      userId: d.userId,
      date: daysAgo(d.daysBack, 11, 30),
      createdAt: daysAgo(d.daysBack, 11, 30),
      updatedAt: daysAgo(d.daysBack, 11, 30),
    })),
  });
  console.log("✅  12 damaged items created");

  // ── 6. Password reset tokens ──────────────────────────────────────────────
  // Expired token (used)
  await prisma.passwordResetToken.create({
    data: {
      token: randomBytes(32).toString("hex"),
      userId: lucas.id,
      expiresAt: daysAgo(3),
      used: true,
      createdAt: daysAgo(3, 9),
    },
  });
  // Active token (not used, expires in future)
  await prisma.passwordResetToken.create({
    data: {
      token: randomBytes(32).toString("hex"),
      userId: inactive.id,
      expiresAt: new Date(Date.now() + 55 * 60 * 1000), // 55 min from now
      used: false,
      createdAt: new Date(Date.now() - 5 * 60 * 1000),
    },
  });
  console.log("✅  2 password reset tokens created (1 used, 1 active)");

  // ── 7. Audit logs — all action types ─────────────────────────────────────
  const auditEntries = [
    // User management
    { action: "USER_CREATED",              entityType: "User",        entityId: sophie.id,            userId: admin.id,  daysBack: 90, details: { name: "Sophie Martin",  role: "USER" } },
    { action: "USER_CREATED",              entityType: "User",        entityId: lucas.id,             userId: admin.id,  daysBack: 90, details: { name: "Lucas Bernard",  role: "USER" } },
    { action: "USER_CREATED",              entityType: "User",        entityId: inactive.id,          userId: admin.id,  daysBack: 60, details: { name: "Camille Rousseau", role: "USER" } },
    { action: "USER_UPDATED",              entityType: "User",        entityId: lucas.id,             userId: admin.id,  daysBack: 45, details: { field: "active", from: true, to: false } },
    { action: "USER_UPDATED",              entityType: "User",        entityId: lucas.id,             userId: admin.id,  daysBack: 44, details: { field: "active", from: false, to: true } },
    { action: "PASSWORD_CHANGED",          entityType: "User",        entityId: sophie.id,            userId: sophie.id, daysBack: 30, details: {} },
    { action: "PASSWORD_RESET_REQUESTED",  entityType: "User",        entityId: lucas.id,             userId: lucas.id,  daysBack: 3,  details: { email: "lucas@bijouterie.fr" } },
    { action: "PASSWORD_RESET_COMPLETED",  entityType: "User",        entityId: lucas.id,             userId: lucas.id,  daysBack: 3,  details: {} },
    // Category management
    { action: "CATEGORY_CREATED",          entityType: "Category",    entityId: catMontres.id,        userId: admin.id,  daysBack: 88, details: { name: "Montres" } },
    { action: "CATEGORY_CREATED",          entityType: "Category",    entityId: catParures.id,        userId: admin.id,  daysBack: 85, details: { name: "Parures" } },
    { action: "CATEGORY_UPDATED",          entityType: "Category",    entityId: catBagues.id,         userId: admin.id,  daysBack: 55, details: { field: "description", to: "Bagues en or 9K et 18K" } },
    { action: "CATEGORY_DELETED",          entityType: "Category",    entityId: "deleted-cat-xyz",    userId: admin.id,  daysBack: 70, details: { name: "Accessoires" } },
    // Product management
    { action: "PRODUCT_CREATED",           entityType: "Product",     entityId: createdProducts[0].id, userId: admin.id, daysBack: 87, details: { serialNumber: "BIJ-001-BAGUE" } },
    { action: "PRODUCT_CREATED",           entityType: "Product",     entityId: createdProducts[6].id, userId: admin.id, daysBack: 85, details: { serialNumber: "BIJ-007-COLL" } },
    { action: "PRODUCT_UPDATED",           entityType: "Product",     entityId: createdProducts[1].id, userId: admin.id, daysBack: 40, details: { field: "salePrice", from: 320, to: 350 } },
    { action: "STOCK_MODIFIED",            entityType: "Product",     entityId: createdProducts[7].id, userId: admin.id, daysBack: 20, details: { field: "quantity", from: 10, to: 12, reason: "stock correction" } },
    { action: "PRODUCT_ARCHIVED",          entityType: "Product",     entityId: createdProducts[23].id, userId: admin.id, daysBack: 8,  details: { serialNumber: "BIJ-024-ARCH", reason: "quantity reached 0" } },
    { action: "PRODUCT_ARCHIVED",          entityType: "Product",     entityId: createdProducts[24].id, userId: admin.id, daysBack: 15, details: { serialNumber: "BIJ-025-ARCH", reason: "quantity reached 0" } },
    { action: "PRODUCT_ARCHIVED",          entityType: "Product",     entityId: createdProducts[25].id, userId: admin.id, daysBack: 22, details: { serialNumber: "BIJ-026-ARCH", reason: "quantity reached 0" } },
    { action: "PRODUCT_DELETED",           entityType: "Product",     entityId: "deleted-prod-abc",    userId: admin.id, daysBack: 50, details: { serialNumber: "BIJ-OLD-999", reason: "bad entry" } },
    // Sales
    { action: "SALE_CREATED",              entityType: "Sale",        entityId: undefined,            userId: sophie.id, daysBack: 1,  details: { totalAmount: 890,  items: 1 } },
    { action: "SALE_CREATED",              entityType: "Sale",        entityId: undefined,            userId: lucas.id,  daysBack: 1,  details: { totalAmount: 350,  items: 1 } },
    { action: "SALE_CREATED",              entityType: "Sale",        entityId: undefined,            userId: sophie.id, daysBack: 2,  details: { totalAmount: 1540, items: 2 } },
    // Damaged items
    { action: "DAMAGED_ITEM_CREATED",      entityType: "DamagedItem", entityId: undefined,            userId: sophie.id, daysBack: 2,  details: { description: "Bague fissurée", value: 450 } },
    { action: "DAMAGED_ITEM_CREATED",      entityType: "DamagedItem", entityId: undefined,            userId: lucas.id,  daysBack: 7,  details: { description: "Bracelet cassé", value: 280 } },
    { action: "DAMAGED_ITEM_CREATED",      entityType: "DamagedItem", entityId: undefined,            userId: admin.id,  daysBack: 80, details: { description: "Collier rivière — diamant perdu", value: 1800 } },
    // Settings
    { action: "SETTINGS_UPDATED",          entityType: "Settings",    entityId: undefined,            userId: admin.id,  daysBack: 60, details: { field: "lowStockAlert", value: true } },
  ] as const;

  await prisma.auditLog.createMany({
    data: auditEntries.map((e, i) => ({
      action: e.action,
      entityType: e.entityType,
      entityId: e.entityId ?? null,
      userId: e.userId,
      details: JSON.stringify(e.details),
      createdAt: daysAgo(e.daysBack, 9 + (i % 8), (i * 11) % 60),
    })),
  });
  console.log(`✅  ${auditEntries.length} audit log entries created`);

  // ── Summary ───────────────────────────────────────────────────────────────
  const [
    userCount,
    categoryCount,
    productCount,
    archivedCount,
    saleCount,
    saleItemCount,
    damagedCount,
    tokenCount,
    auditCount,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.category.count(),
    prisma.product.count({ where: { archived: false } }),
    prisma.product.count({ where: { archived: true } }),
    prisma.sale.count(),
    prisma.saleItem.count(),
    prisma.damagedItem.count(),
    prisma.passwordResetToken.count(),
    prisma.auditLog.count(),
  ]);

  console.log("\n╔══════════════════════════════════════╗");
  console.log("║         DATABASE SUMMARY              ║");
  console.log("╠══════════════════════════════════════╣");
  console.log(`║  Users              ${String(userCount).padStart(4)}               ║`);
  console.log(`║  Categories         ${String(categoryCount).padStart(4)}               ║`);
  console.log(`║  Active products    ${String(productCount).padStart(4)}               ║`);
  console.log(`║  Archived products  ${String(archivedCount).padStart(4)}               ║`);
  console.log(`║  Sales              ${String(saleCount).padStart(4)}               ║`);
  console.log(`║  Sale items         ${String(saleItemCount).padStart(4)}               ║`);
  console.log(`║  Damaged items      ${String(damagedCount).padStart(4)}               ║`);
  console.log(`║  Reset tokens       ${String(tokenCount).padStart(4)}               ║`);
  console.log(`║  Audit log entries  ${String(auditCount).padStart(4)}               ║`);
  console.log("╠══════════════════════════════════════╣");
  console.log("║        LOGIN CREDENTIALS              ║");
  console.log("╠══════════════════════════════════════╣");
  console.log("║  Admin:   admin@bijouterie.fr         ║");
  console.log("║           password: admin123          ║");
  console.log("║                                       ║");
  console.log("║  Staff:   sophie@bijouterie.fr        ║");
  console.log("║           password: user123           ║");
  console.log("║                                       ║");
  console.log("║  Staff:   lucas@bijouterie.fr         ║");
  console.log("║           password: user123           ║");
  console.log("╚══════════════════════════════════════╝\n");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
