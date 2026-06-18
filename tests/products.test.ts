import { describe, expect, it } from "vitest";
import { categoryDiscountPercent, filterProducts, getProductPricing, products } from "@/lib/products";

describe("product categories", () => {
  it("filters products by active category", () => {
    expect(filterProducts("core")).toHaveLength(2);
    expect(filterProducts("zero")).toHaveLength(1);
    expect(filterProducts("recovery")).toHaveLength(1);
    expect(filterProducts("limited")).toHaveLength(1);
  });

  it("keeps every product assigned to a visible category", () => {
    const categories = new Set(products.map((product) => product.category));

    expect(categories).toEqual(new Set(["core", "zero", "recovery", "limited"]));
  });

  it("keeps category pricing at the product list values", () => {
    expect(products.map((product) => [product.id, product.priceCents])).toEqual([
      ["standard-plan", 0],
      ["plus-plan", 399],
      ["premium-plan", 1099],
      ["metal-plan", 1899],
      ["ultra-plan", 4500]
    ]);
  });

  it("applies the category discount to travel and protection plans", () => {
    expect(categoryDiscountPercent).toBe(10);

    const pricingById = Object.fromEntries(products.map((product) => [product.id, getProductPricing(product)]));

    expect(pricingById["premium-plan"]).toMatchObject({
      originalPriceCents: 1099,
      salePriceCents: 989,
      originalPrice: "$10.99",
      salePrice: "$9.89",
      isDiscounted: true
    });
    expect(pricingById["metal-plan"].salePrice).toBe("$17.09");
    expect(pricingById["metal-plan"]).toMatchObject({
      originalPriceCents: 1899,
      salePriceCents: 1709,
      originalPrice: "$18.99",
      salePrice: "$17.09",
      isDiscounted: true
    });
    expect(pricingById["standard-plan"].isDiscounted).toBe(false);
    expect(pricingById["ultra-plan"].salePriceCents).toBe(4500);
  });
});
