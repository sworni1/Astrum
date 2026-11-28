import { describe, expect, it } from "vitest";
import {
  Currency,
  ProductCategory,
} from "@/common/types/product.types";
import type { SellerProduct } from "@/common/types/sellerProduct.types";
import type { SellerProductForm } from "@/common/zodSchemes/seller-product.scheme";
import {
  emptyProductForm,
  formToInput,
  formToUpdateInput,
  productToForm,
  sellerProductPathWithReturn,
} from "@/features/pages/SellerProductForm/lib/productForm";

const product: SellerProduct = {
  id: "product-1",
  businessId: "shop-1",
  name: "Drill",
  description: "A useful power drill",
  quantity: 3,
  price: 19.99,
  discount: null,
  category: ProductCategory.Home,
  currency: Currency.RUB,
  images: ["https://cdn.test/one.png", "https://cdn.test/two.png"],
  previewImage: "https://cdn.test/drill.png",
  isOutOfStock: false,
  createdAt: "2026-11-01T10:00:00.000Z",
  updatedAt: "2026-11-02T10:00:00.000Z",
  publishedAt: null,
  state: "draft",
};

const form: SellerProductForm = {
  ...emptyProductForm,
  name: " Drill ",
  description: " A useful power drill ",
  quantity: "0",
  price: "19.99",
  discount: "2.5",
  previewImage: " https://cdn.test/drill.png ",
  images: "https://cdn.test/one.png\n\n https://cdn.test/two.png ",
};

describe("productToForm", () => {
  it("opens the edit form from the loaded row", () => {
    expect(productToForm(product)).toMatchObject({
      name: "Drill",
      quantity: "3",
      discount: "",
      category: ProductCategory.Home,
      images: "https://cdn.test/one.png\nhttps://cdn.test/two.png",
    });
  });
});

describe("formToInput", () => {
  it("trims text, parses numbers and drops blank gallery lines", () => {
    expect(formToInput(form)).toEqual({
      name: "Drill",
      description: "A useful power drill",
      quantity: 0,
      price: 19.99,
      discount: 2.5,
      category: ProductCategory.Electronics,
      currency: Currency.RUB,
      previewImage: "https://cdn.test/drill.png",
      images: ["https://cdn.test/one.png", "https://cdn.test/two.png"],
    });
  });

  it("clears the discount when the field is empty", () => {
    expect(formToInput({ ...form, discount: "  " }).discount).toBeNull();
  });
});

describe("formToUpdateInput", () => {
  it("carries the stored updatedAt as the conflict token", () => {
    expect(formToUpdateInput(form, product).updatedAt).toBe(product.updatedAt);
  });
});

describe("sellerProductPathWithReturn", () => {
  it("keeps the list query on the way back", () => {
    expect(
      sellerProductPathWithReturn(
        "/seller/products/new",
        "/seller/products?page=2&search=lamp",
      ),
    ).toBe("/seller/products/new?page=2&search=lamp");
  });
});
