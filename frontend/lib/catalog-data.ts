export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  symbol: string;
  tone: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  brand: string;
  description: string;
  price: number;
  originalPrice: number | null;
  symbol: string;
  tone: string;
  badge?: string;
  stock: number;
};

export const categories: Category[] = [
  { id: "cat-electronics", name: "Electronics", slug: "electronics", description: "Everyday tech, thoughtfully selected.", symbol: "◉", tone: "sage" },
  { id: "cat-home", name: "Home & Living", slug: "home-living", description: "Small details that make a space yours.", symbol: "⌂", tone: "sand" },
  { id: "cat-fashion", name: "Fashion", slug: "fashion", description: "Easy pieces for everyday living.", symbol: "◇", tone: "rose" },
  { id: "cat-accessories", name: "Accessories", slug: "accessories", description: "The finishing touches.", symbol: "✳", tone: "lavender" },
  { id: "cat-wellness", name: "Wellness", slug: "wellness", description: "A little care for your daily routine.", symbol: "✿", tone: "mint" },
];

export const products: Product[] = [
  { id: "prd-001", name: "Studio Wireless Headphones", slug: "studio-wireless-headphones", categorySlug: "electronics", categoryName: "Electronics", brand: "North Audio", description: "Comfort-first wireless headphones with balanced sound, soft-touch finishes and a long-lasting battery for everyday listening.", price: 189000, originalPrice: 229000, symbol: "◖", tone: "sage", badge: "BESTSELLER", stock: 18 },
  { id: "prd-002", name: "Arc Desk Lamp", slug: "arc-desk-lamp", categorySlug: "home-living", categoryName: "Home & Living", brand: "Form House", description: "A sculptural desk lamp that brings warm, focused light to your reading corner or workspace.", price: 128000, originalPrice: null, symbol: "◒", tone: "sand", stock: 12 },
  { id: "prd-003", name: "Everyday Canvas Tote", slug: "everyday-canvas-tote", categorySlug: "fashion", categoryName: "Fashion", brand: "Common Goods", description: "A sturdy, roomy canvas carryall made for market mornings, work days and everything in between.", price: 42000, originalPrice: 52000, symbol: "▱", tone: "rose", badge: "−19%", stock: 30 },
  { id: "prd-004", name: "Minimal Ceramic Set", slug: "minimal-ceramic-set", categorySlug: "home-living", categoryName: "Home & Living", brand: "Form House", description: "A simple pair of hand-finished ceramic pieces with a quiet, timeless silhouette.", price: 76000, originalPrice: null, symbol: "◡", tone: "sand", stock: 9 },
  { id: "prd-005", name: "Everyday Analog Watch", slug: "everyday-analog-watch", categorySlug: "accessories", categoryName: "Accessories", brand: "Meridian", description: "A clean everyday timepiece with a comfortable strap and a minimal dial.", price: 165000, originalPrice: 195000, symbol: "◷", tone: "lavender", badge: "−15%", stock: 7 },
  { id: "prd-006", name: "Calm Essential Oil Set", slug: "calm-essential-oil-set", categorySlug: "wellness", categoryName: "Wellness", brand: "Still Day", description: "A gentle trio of aromatic blends for a calmer start or a slower evening.", price: 59000, originalPrice: null, symbol: "✿", tone: "mint", stock: 24 },
  { id: "prd-007", name: "Portable Bluetooth Speaker", slug: "portable-bluetooth-speaker", categorySlug: "electronics", categoryName: "Electronics", brand: "North Audio", description: "Compact, room-filling sound in a portable form designed to move with you.", price: 98000, originalPrice: null, symbol: "◉", tone: "sage", stock: 14 },
  { id: "prd-008", name: "Soft Knit Everyday Scarf", slug: "soft-knit-everyday-scarf", categorySlug: "fashion", categoryName: "Fashion", brand: "Common Goods", description: "A soft, easy layer with a relaxed drape and a versatile neutral finish.", price: 48000, originalPrice: null, symbol: "〰", tone: "rose", stock: 16 },
  { id: "prd-009", name: "Sculpted Glass Vase", slug: "sculpted-glass-vase", categorySlug: "home-living", categoryName: "Home & Living", brand: "Form House", description: "A softly sculpted glass vase that looks just as lovely with a single stem as it does on its own.", price: 67000, originalPrice: 79000, symbol: "♧", tone: "sand", badge: "−15%", stock: 11 },
  { id: "prd-010", name: "Daily Carry Pouch", slug: "daily-carry-pouch", categorySlug: "accessories", categoryName: "Accessories", brand: "Meridian", description: "A compact organiser for the small essentials you like to keep close.", price: 35000, originalPrice: null, symbol: "▰", tone: "lavender", stock: 22 },
  { id: "prd-011", name: "Slow Morning Tea Set", slug: "slow-morning-tea-set", categorySlug: "wellness", categoryName: "Wellness", brand: "Still Day", description: "A comforting loose-leaf tea selection for a more intentional morning ritual.", price: 39000, originalPrice: null, symbol: "♨", tone: "mint", stock: 19 },
  { id: "prd-012", name: "Pocket Bluetooth Earbuds", slug: "pocket-bluetooth-earbuds", categorySlug: "electronics", categoryName: "Electronics", brand: "North Audio", description: "Lightweight everyday earbuds with a compact charging case and clear sound.", price: 112000, originalPrice: 139000, symbol: "◌", tone: "sage", badge: "−19%", stock: 0 },
];

export function formatPrice(price: number) {
  return `Ks ${price.toLocaleString("en-US")}`;
}

export function getProduct(slug: string) {
  return products.find((product) => product.slug === slug);
}

export function getCategory(slug: string) {
  return categories.find((category) => category.slug === slug);
}
