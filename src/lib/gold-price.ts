// Gold price service abstraction
// Currently uses mock data, can be connected to a real API

interface GoldPrice {
  pricePerGram: {
    k9: number;
    k18: number;
  };
  currency: string;
  lastUpdated: Date;
}

// Mock implementation - replace with real API call
async function fetchGoldPrice(): Promise<GoldPrice> {
  // In production, this would call process.env.GOLD_PRICE_API_URL
  return {
    pricePerGram: {
      k9: 75.0,   // TND per gram for 9K gold
      k18: 150.0, // TND per gram for 18K gold
    },
    currency: "TND",
    lastUpdated: new Date(),
  };
}

let cachedPrice: GoldPrice | null = null;
let cacheExpiry: Date | null = null;

export async function getGoldPrice(): Promise<GoldPrice> {
  const now = new Date();
  if (cachedPrice && cacheExpiry && now < cacheExpiry) {
    return cachedPrice;
  }

  cachedPrice = await fetchGoldPrice();
  cacheExpiry = new Date(now.getTime() + 30 * 60 * 1000); // 30 min cache
  return cachedPrice;
}

export function calculateGoldValue(weightGrams: number, karat: "K9" | "K18", pricePerGram: number): number {
  return weightGrams * pricePerGram;
}
