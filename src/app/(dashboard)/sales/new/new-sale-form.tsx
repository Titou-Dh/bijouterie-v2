"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
  Search,
  Plus,
  Trash2,
  ShoppingCart,
  CheckCircle,
  Loader2,
  FileText,
  ArrowLeft,
  Package,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { searchProductBySerial } from "@/actions/inventory";
import { createSale } from "@/actions/sales";
import { formatCurrency, formatWeight, cn } from "@/lib/utils";
import { generateSaleReceipt } from "@/lib/pdf";
import Link from "next/link";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ProductResult {
  id: string;
  serialNumber: string;
  description: string;
  quantity: number;
  purchasePrice: number;
  salePrice: number | null;
  weight: number;
  karat: string;
  imageUrl: string | null;
  category: { id: string; name: string };
}

interface CartItem {
  productId: string;
  serialNumber: string;
  description: string;
  karat: string;
  weight: number;
  availableQty: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function NewSaleForm() {
  // ---- Search state ----
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<ProductResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- Selected product state ----
  const [selectedProduct, setSelectedProduct] = useState<ProductResult | null>(
    null
  );
  const [itemQuantity, setItemQuantity] = useState(1);
  const [itemUnitPrice, setItemUnitPrice] = useState(0);

  // ---- Cart state ----
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // ---- Submission state ----
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedSale, setCompletedSale] = useState<{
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
  } | null>(null);

  // ---- Grand total ----
  const grandTotal = cartItems.reduce((sum, item) => sum + item.totalPrice, 0);

  // ---- Click outside to close dropdown ----
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ---- Debounced search ----
  const handleSearch = useCallback((value: string) => {
    setSearchTerm(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (value.trim().length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    setIsSearching(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const result = await searchProductBySerial(value.trim());
        if (result.success && result.data) {
          setSearchResults(result.data as ProductResult[]);
          setShowDropdown(true);
        } else {
          setSearchResults([]);
        }
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 350);
  }, []);

  // ---- Select a product from dropdown ----
  const handleSelectProduct = useCallback((product: ProductResult) => {
    setSelectedProduct(product);
    setItemQuantity(1);
    setItemUnitPrice(product.salePrice ?? product.purchasePrice);
    setSearchTerm("");
    setShowDropdown(false);
    setSearchResults([]);
  }, []);

  // ---- Add item to cart ----
  const handleAddToCart = useCallback(() => {
    if (!selectedProduct) return;

    // Check if product already in cart
    const existing = cartItems.find(
      (i) => i.productId === selectedProduct.id
    );
    const currentCartQty = existing ? existing.quantity : 0;

    if (currentCartQty + itemQuantity > selectedProduct.quantity) {
      toast.error(
        `Stock insuffisant. Disponible: ${selectedProduct.quantity - currentCartQty}`
      );
      return;
    }

    if (itemQuantity <= 0) {
      toast.error("La quantite doit etre positive");
      return;
    }

    if (itemUnitPrice <= 0) {
      toast.error("Le prix unitaire doit etre positif");
      return;
    }

    if (existing) {
      // Update existing cart item
      setCartItems((prev) =>
        prev.map((item) =>
          item.productId === selectedProduct.id
            ? {
                ...item,
                quantity: item.quantity + itemQuantity,
                totalPrice: (item.quantity + itemQuantity) * item.unitPrice,
              }
            : item
        )
      );
    } else {
      // Add new cart item
      const newItem: CartItem = {
        productId: selectedProduct.id,
        serialNumber: selectedProduct.serialNumber,
        description: selectedProduct.description,
        karat: selectedProduct.karat,
        weight: selectedProduct.weight,
        availableQty: selectedProduct.quantity,
        quantity: itemQuantity,
        unitPrice: itemUnitPrice,
        totalPrice: itemQuantity * itemUnitPrice,
      };
      setCartItems((prev) => [...prev, newItem]);
    }

    toast.success(`"${selectedProduct.description}" ajoute au panier`);
    setSelectedProduct(null);
    setItemQuantity(1);
    setItemUnitPrice(0);
  }, [selectedProduct, itemQuantity, itemUnitPrice, cartItems]);

  // ---- Remove item from cart ----
  const handleRemoveFromCart = useCallback((productId: string) => {
    setCartItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  // ---- Finalize sale ----
  const handleFinalizeSale = useCallback(async () => {
    if (cartItems.length === 0) {
      toast.error("Le panier est vide");
      return;
    }

    setIsSubmitting(true);
    try {
      const saleData = {
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      };

      const result = await createSale(saleData);

      if (result.success && result.data) {
        toast.success("Vente enregistree avec succes!");
        setCompletedSale({
          id: result.data.id,
          createdAt: result.data.createdAt,
          user: { name: result.data.user?.name || "Utilisateur" },
          totalAmount: result.data.totalAmount,
          items: result.data.items.map((item) => ({
            serialNumber: item.serialNumber,
            description: item.description,
            karat: item.karat,
            weight: item.weight,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
          })),
        });
        setCartItems([]);
      } else {
        toast.error(result.error || "Erreur lors de la creation de la vente");
      }
    } catch {
      toast.error("Une erreur inattendue est survenue");
    } finally {
      setIsSubmitting(false);
    }
  }, [cartItems]);

  // ---- Generate PDF receipt ----
  const handleGenerateReceipt = useCallback(() => {
    if (!completedSale) return;
    try {
      const doc = generateSaleReceipt(completedSale);
      doc.save(`recu-vente-${completedSale.id}.pdf`);
      toast.success("Recu genere avec succes");
    } catch {
      toast.error("Erreur lors de la generation du recu");
    }
  }, [completedSale]);

  // ---- If sale completed, show success view ----
  if (completedSale) {
    return (
      <div className="space-y-6">
        <PageHeader title="Vente finalisee" />

        <Card className="max-w-lg mx-auto">
          <CardContent className="p-8 text-center space-y-4">
            <div className="flex justify-center">
              <div className="h-16 w-16 rounded-full bg-success/10 flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-success" />
              </div>
            </div>
            <div>
              <h2 className="text-xl font-bold">Vente enregistree!</h2>
              <p className="text-muted-foreground mt-1">
                N&deg; {completedSale.id}
              </p>
            </div>
            <p className="text-3xl font-bold text-gold">
              {formatCurrency(completedSale.totalAmount)}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Button onClick={handleGenerateReceipt} variant="outline">
                <FileText className="h-4 w-4" />
                Telecharger le recu
              </Button>
              <Button asChild>
                <Link href="/sales/new">
                  <Plus className="h-4 w-4" />
                  Nouvelle vente
                </Link>
              </Button>
            </div>
            <Button
              asChild
              variant="ghost"
              className="text-muted-foreground"
            >
              <Link href={`/sales/${completedSale.id}`}>
                Voir les details de la vente
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ---- Main form view ----
  return (
    <div className="space-y-6">
      <PageHeader
        title="Nouvelle vente"
        description="Recherchez des produits et ajoutez-les au panier"
      >
        <Button asChild variant="outline">
          <Link href="/sales">
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Search + Product Details */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Search className="h-4 w-4" />
                Rechercher un produit
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div ref={searchRef} className="relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Tapez un numero de serie..."
                    value={searchTerm}
                    onChange={(e) => handleSearch(e.target.value)}
                    onFocus={() => {
                      if (searchResults.length > 0) setShowDropdown(true);
                    }}
                    className="pl-10"
                  />
                  {isSearching && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                  )}
                </div>

                {/* Search dropdown */}
                {showDropdown && searchResults.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 rounded-lg border bg-popover shadow-lg max-h-72 overflow-auto">
                    {searchResults.map((product) => {
                      const alreadyInCart = cartItems.some(
                        (c) => c.productId === product.id
                      );
                      return (
                        <button
                          key={product.id}
                          type="button"
                          onClick={() => handleSelectProduct(product)}
                          className={cn(
                            "w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors border-b last:border-b-0 flex items-center justify-between gap-3",
                            alreadyInCart && "bg-gold/5"
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm font-medium">
                                {product.serialNumber}
                              </span>
                              <Badge
                                variant="outline"
                                className="text-xs shrink-0"
                              >
                                {product.karat === "K9" ? "9K" : "18K"}
                              </Badge>
                              {alreadyInCart && (
                                <Badge variant="secondary" className="text-xs shrink-0">
                                  Dans le panier
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground truncate mt-0.5">
                              {product.description}
                            </p>
                            <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                              <span>Stock: {product.quantity}</span>
                              <span>{formatWeight(product.weight)}</span>
                              <span>{product.category.name}</span>
                            </div>
                          </div>
                          <span className="text-sm font-semibold shrink-0">
                            {formatCurrency(
                              product.salePrice ?? product.purchasePrice
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {showDropdown &&
                  searchResults.length === 0 &&
                  !isSearching &&
                  searchTerm.length >= 2 && (
                    <div className="absolute z-50 w-full mt-1 rounded-lg border bg-popover shadow-lg p-4 text-center text-sm text-muted-foreground">
                      Aucun produit trouve pour &laquo;{searchTerm}&raquo;
                    </div>
                  )}
              </div>
            </CardContent>
          </Card>

          {/* Selected product detail + add form */}
          {selectedProduct && (
            <Card className="border-gold/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Package className="h-4 w-4 text-gold" />
                  Produit selectionne
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium">
                        {selectedProduct.serialNumber}
                      </span>
                      <Badge variant="outline">
                        {selectedProduct.karat === "K9" ? "9K" : "18K"}
                      </Badge>
                    </div>
                    <p className="text-sm">{selectedProduct.description}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span>Categorie: {selectedProduct.category.name}</span>
                      <span>Poids: {formatWeight(selectedProduct.weight)}</span>
                      <span>
                        Stock disponible: {selectedProduct.quantity}
                      </span>
                    </div>
                    <p className="text-sm">
                      Prix suggere:{" "}
                      <span className="font-semibold">
                        {formatCurrency(
                          selectedProduct.salePrice ??
                            selectedProduct.purchasePrice
                        )}
                      </span>
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="quantity">Quantite</Label>
                      <Input
                        id="quantity"
                        type="number"
                        min={1}
                        max={selectedProduct.quantity}
                        value={itemQuantity}
                        onChange={(e) =>
                          setItemQuantity(parseInt(e.target.value) || 1)
                        }
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="unitPrice">Prix unitaire</Label>
                      <Input
                        id="unitPrice"
                        type="number"
                        min={0}
                        step={0.01}
                        value={itemUnitPrice}
                        onChange={(e) =>
                          setItemUnitPrice(parseFloat(e.target.value) || 0)
                        }
                        className="mt-1"
                      />
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-sm text-muted-foreground">
                        Sous-total:{" "}
                        <span className="font-semibold text-foreground">
                          {formatCurrency(itemQuantity * itemUnitPrice)}
                        </span>
                      </span>
                      <Button onClick={handleAddToCart} size="sm">
                        <Plus className="h-4 w-4" />
                        Ajouter
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Cart table */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ShoppingCart className="h-4 w-4" />
                Panier
                {cartItems.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {cartItems.length}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {cartItems.length === 0 ? (
                <div className="text-center py-8 text-sm text-muted-foreground">
                  <ShoppingCart className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  Le panier est vide. Recherchez et ajoutez des produits.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>N&deg; Serie</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Carat</TableHead>
                      <TableHead className="text-right">Qte</TableHead>
                      <TableHead className="text-right">Prix unit.</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cartItems.map((item) => (
                      <TableRow key={item.productId}>
                        <TableCell className="font-mono text-xs">
                          {item.serialNumber}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate">
                          {item.description}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {item.karat === "K9" ? "9K" : "18K"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {item.quantity}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(item.unitPrice)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(item.totalPrice)}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              handleRemoveFromCart(item.productId)
                            }
                            className="h-8 w-8 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={5} className="text-right font-semibold">
                        Total general
                      </TableCell>
                      <TableCell className="text-right text-lg font-bold text-gold">
                        {formatCurrency(grandTotal)}
                      </TableCell>
                      <TableCell />
                    </TableRow>
                  </TableFooter>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column: Summary + Finalize */}
        <div className="space-y-4">
          <Card className="sticky top-4">
            <CardHeader>
              <CardTitle className="text-base">Resume de la vente</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Articles</span>
                  <span>{cartItems.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Quantite totale
                  </span>
                  <span>
                    {cartItems.reduce((sum, i) => sum + i.quantity, 0)}
                  </span>
                </div>
                <div className="h-px bg-border my-2" />
                <div className="flex justify-between items-center">
                  <span className="font-semibold">Total</span>
                  <span className="text-2xl font-bold text-gold">
                    {formatCurrency(grandTotal)}
                  </span>
                </div>
              </div>

              <Button
                onClick={handleFinalizeSale}
                disabled={cartItems.length === 0 || isSubmitting}
                className="w-full bg-gold hover:bg-gold/90 text-white"
                size="lg"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Traitement...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4" />
                    Finaliser la vente
                  </>
                )}
              </Button>

              {cartItems.length === 0 && (
                <p className="text-xs text-center text-muted-foreground">
                  Ajoutez des produits au panier pour finaliser la vente
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
