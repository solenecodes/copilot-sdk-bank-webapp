export type ProductCategory = "core" | "zero" | "recovery" | "limited";

export type PulseProduct = {
  id: string;
  name: string;
  category: ProductCategory;
  categoryLabel: string;
  price: string;
  priceCents: number;
  accent: "blue" | "red" | "green" | "mint" | "amber" | "violet";
  tone: "black" | "silver" | "white" | "charcoal";
  description: string;
  composition: string;
  ingredients: string[];
  drinkWindow: string;
  carbonation: "Virtual" | "Physical";
  recommendation: string;
  image: string;
};

export type ProductPricing = {
  originalPriceCents: number;
  salePriceCents: number;
  originalPrice: string;
  salePrice: string;
  isDiscounted: boolean;
};

export const discountedCategories = new Set<ProductCategory>(["zero", "recovery"]);
export const categoryDiscountPercent = 10;

export const categories: Array<{ id: ProductCategory; label: string }> = [
  { id: "core", label: "Everyday" },
  { id: "zero", label: "Travel" },
  { id: "recovery", label: "Protection" },
  { id: "limited", label: "Elite" }
];

export const products: PulseProduct[] = [
  {
    id: "standard-plan",
    name: "Seed",
    category: "core",
    categoryLabel: "Everyday",
    price: "$0.00",
    priceCents: 0,
    accent: "blue",
    tone: "black",
    description: "Start with essential daily banking and instant transfers in one app.",
    composition: "Entry plan, instant transfers, virtual card included.",
    ingredients: ["Instant local transfers", "Real-time spend alerts", "Basic budgeting spaces", "Virtual card"],
    drinkWindow: "Available immediately after onboarding.",
    carbonation: "Virtual",
    recommendation: "Best for first-time digital banking users.",
    image: "/assets/subscriptions/plan-standard.svg"
  },
  {
    id: "plus-plan",
    name: "Flow",
    category: "core",
    categoryLabel: "Everyday",
    price: "$3.99",
    priceCents: 399,
    accent: "red",
    tone: "silver",
    description: "Upgrade daily banking with stronger controls and expanded card features.",
    composition: "Balanced monthly plan with stronger spend controls.",
    ingredients: ["Disposable virtual cards", "Advanced spending insights", "Priority in-app support", "Extra cashback partners"],
    drinkWindow: "Activated immediately after confirming your subscription.",
    carbonation: "Virtual",
    recommendation: "Best for users who want more control without moving to premium tiers.",
    image: "/assets/subscriptions/plan-plus.svg"
  },
  {
    id: "premium-plan",
    name: "Horizon",
    category: "zero",
    categoryLabel: "Travel",
    price: "$10.99",
    priceCents: 1099,
    accent: "green",
    tone: "white",
    description: "Travel with better limits, stronger insurance cover, and global comfort.",
    composition: "Travel-focused plan for frequent flyers and remote workers.",
    ingredients: ["Airport lounge passes", "Travel insurance", "Higher FX allowance", "Priority card replacement"],
    drinkWindow: "Most travel benefits unlock instantly after plan upgrade.",
    carbonation: "Physical",
    recommendation: "Best for users who travel regularly and want premium protections.",
    image: "/assets/subscriptions/plan-premium.svg"
  },
  {
    id: "metal-plan",
    name: "Fortis",
    category: "recovery",
    categoryLabel: "Protection",
    price: "$18.99",
    priceCents: 1899,
    accent: "amber",
    tone: "charcoal",
    description: "High-protection plan with elevated limits and priority support.",
    composition: "Protection-first plan with top support.",
    ingredients: ["Extended purchase protection", "Worldwide medical cover", "Higher ATM limits", "Exclusive cashback tiers"],
    drinkWindow: "Physical card ships after identity verification.",
    carbonation: "Physical",
    recommendation: "Best for high-activity users who need stronger protection and limits.",
    image: "/assets/subscriptions/plan-metal.svg"
  },
  {
    id: "ultra-plan",
    name: "Vertex",
    category: "limited",
    categoryLabel: "Elite",
    price: "$45.00",
    priceCents: 4500,
    accent: "violet",
    tone: "silver",
    description: "Top-tier experience with concierge features and the highest limits.",
    composition: "Elite plan for global lifestyle and advanced wealth features.",
    ingredients: ["Unlimited lounge access", "Global data roaming packs", "Dedicated relationship support", "Expanded investment perks"],
    drinkWindow: "Elite benefits unlock right after activation.",
    carbonation: "Virtual",
    recommendation: "Best for clients who want the highest limits, perks, and concierge-level service.",
    image: "/assets/subscriptions/plan-ultra.svg"
  }
];

export function filterProducts(category: ProductCategory, list = products) {
  return list.filter((product) => product.category === category);
}

export function formatPrice(priceCents: number) {
  return `$${(priceCents / 100).toFixed(2)}`;
}

export function getDiscountedPriceCents(priceCents: number) {
  return Math.round(priceCents * ((100 - categoryDiscountPercent) / 100));
}

export function getProductPricing(product: Pick<PulseProduct, "category" | "priceCents">): ProductPricing {
  const isDiscounted = discountedCategories.has(product.category);
  const salePriceCents = isDiscounted ? getDiscountedPriceCents(product.priceCents) : product.priceCents;

  return {
    originalPriceCents: product.priceCents,
    salePriceCents,
    originalPrice: formatPrice(product.priceCents),
    salePrice: formatPrice(salePriceCents),
    isDiscounted
  };
}
