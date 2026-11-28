import { describe, expect, it } from "vitest";
import {
  filtersFromSearchParams,
  positivePage,
  returnToFromSearchParams,
  sellerProductsPath,
} from "@/common/helpers/sellerProductFilters";

const params = (values: Record<string, string>) => ({
  get: (name: string) => values[name] ?? null,
});

describe("positivePage", () => {
  it("falls back to one for a missing or invalid page", () => {
    expect(positivePage(null)).toBe(1);
    expect(positivePage("0")).toBe(1);
    expect(positivePage("abc")).toBe(1);
    expect(positivePage("3")).toBe(3);
  });
});

describe("filtersFromSearchParams", () => {
  it("reads page, trimmed search and a known state", () => {
    expect(
      filtersFromSearchParams(
        params({ page: "2", search: "  drill  ", state: "published" }),
      ),
    ).toEqual({ page: 2, search: "drill", state: "published" });
  });

  it("falls back to all for an unknown state", () => {
    expect(filtersFromSearchParams(params({ state: "nope" })).state).toBe("all");
  });
});

describe("sellerProductsPath", () => {
  it("always keeps the page and omits empty filters", () => {
    expect(
      sellerProductsPath({ page: 2, search: "", state: "all" }),
    ).toBe("/seller/products?page=2");
  });

  it("round trips through the search params", () => {
    const path = sellerProductsPath({
      page: 3,
      search: "lamp",
      state: "draft",
    });

    expect(path).toBe("/seller/products?page=3&search=lamp&state=draft");
    expect(path).toBe(
      returnToFromSearchParams(
        params({ page: "3", search: "lamp", state: "draft" }),
      ),
    );
  });
});
