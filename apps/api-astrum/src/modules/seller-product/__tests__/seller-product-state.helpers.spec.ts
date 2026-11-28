import {
  readSellerSearch,
  readSellerState,
  sellerStateOf,
} from "../helpers/seller-product-state.helpers";

describe("sellerStateOf", () => {
  it("labels the three seller states from the column pair", () => {
    expect(sellerStateOf({ status: "Draft", visibility: "Draft" })).toBe(
      "draft",
    );
    expect(sellerStateOf({ status: "Draft", visibility: "Public" })).toBe(
      "draft",
    );
    expect(sellerStateOf({ status: "Published", visibility: "Public" })).toBe(
      "published",
    );
    expect(sellerStateOf({ status: "Published", visibility: "Private" })).toBe(
      "withdrawn",
    );
    expect(
      sellerStateOf({ status: "Discontinued", visibility: "Private" }),
    ).toBe("withdrawn");
    expect(sellerStateOf({ status: "Published", visibility: "Archived" })).toBe(
      "withdrawn",
    );
  });
});

describe("readSellerSearch", () => {
  it("trims and drops an empty value", () => {
    expect(readSellerSearch("  drill  ")).toBe("drill");
    expect(readSellerSearch("   ")).toBeUndefined();
    expect(readSellerSearch(undefined)).toBeUndefined();
  });

  it("refuses a value longer than 100 characters (AC-3)", () => {
    expect(() => readSellerSearch("x".repeat(101))).toThrow(
      expect.objectContaining({ code: "PRODUCT_INVALID_QUERY" }),
    );
  });

  it("refuses a repeated value", () => {
    expect(() => readSellerSearch(["a", "b"])).toThrow(
      expect.objectContaining({ code: "PRODUCT_INVALID_QUERY" }),
    );
  });
});

describe("readSellerState", () => {
  it("accepts the three states and all", () => {
    expect(readSellerState("draft")).toBe("draft");
    expect(readSellerState("published")).toBe("published");
    expect(readSellerState("withdrawn")).toBe("withdrawn");
    expect(readSellerState(undefined)).toBeUndefined();
  });

  it("refuses an unknown state (AC-3)", () => {
    expect(() => readSellerState("archived")).toThrow(
      expect.objectContaining({
        code: "PRODUCT_INVALID_QUERY",
        details: { property: "state" },
      }),
    );
  });
});
