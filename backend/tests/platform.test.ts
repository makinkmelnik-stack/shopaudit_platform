import { describe, it, expect } from "vitest";
import {
  parseShopifyProducts,
  parseWooProducts,
  shopifyProductUrl,
} from "../src/audit-engine/platform";

describe("shopifyProductUrl", () => {
  it("builds the canonical product URL", () => {
    expect(shopifyProductUrl("https://shop.com", "red-tee")).toBe(
      "https://shop.com/products/red-tee"
    );
    expect(shopifyProductUrl("https://shop.com/", "red-tee")).toBe(
      "https://shop.com/products/red-tee"
    );
  });
});

describe("parseShopifyProducts", () => {
  it("maps handles to product URLs", () => {
    const data = {
      products: [
        { id: 1, handle: "red-tee", title: "Red Tee" },
        { id: 2, handle: "blue-jeans" },
        { id: 3, title: "no handle" },
      ],
    };
    expect(parseShopifyProducts(data, "https://shop.com")).toEqual([
      "https://shop.com/products/red-tee",
      "https://shop.com/products/blue-jeans",
    ]);
  });

  it("returns [] for malformed payloads", () => {
    expect(parseShopifyProducts({}, "https://x")).toEqual([]);
    expect(parseShopifyProducts(null, "https://x")).toEqual([]);
    expect(parseShopifyProducts("oops", "https://x")).toEqual([]);
  });
});

describe("parseWooProducts", () => {
  it("collects absolute permalinks", () => {
    const data = [
      { id: 1, permalink: "https://shop.com/product/tee/" },
      { id: 2, permalink: "https://shop.com/product/jeans/" },
      { id: 3 }, // no permalink
      { id: 4, permalink: "not-a-url" },
    ];
    expect(parseWooProducts(data)).toEqual([
      "https://shop.com/product/tee/",
      "https://shop.com/product/jeans/",
    ]);
  });

  it("returns [] when the payload is not an array (e.g. Woo error object)", () => {
    expect(parseWooProducts({ code: "woocommerce_rest_cannot_view" })).toEqual([]);
    expect(parseWooProducts(null)).toEqual([]);
  });
});
