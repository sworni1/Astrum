import {
  Currency,
  ProductCategory,
} from "@/common/types/product.types";
import type {
  SellerProduct,
  SellerProductInput,
  SellerProductUpdateInput,
} from "@/common/types/sellerProduct.types";
import type { SellerProductForm } from "@/common/zodSchemes/seller-product.scheme";

export const emptyProductForm: SellerProductForm = {
  name: "",
  description: "",
  quantity: "1",
  price: "",
  discount: "",
  category: ProductCategory.Electronics,
  currency: Currency.RUB,
  previewImage: "",
  images: "",
};

export const productToForm = (product: SellerProduct): SellerProductForm => ({
  name: product.name,
  description: product.description ?? "",
  quantity: String(product.quantity),
  price: String(product.price),
  discount: product.discount === null ? "" : String(product.discount),
  category: product.category,
  currency: product.currency,
  previewImage: product.previewImage,
  images: product.images.join("\n"),
});

export const formToInput = (values: SellerProductForm): SellerProductInput => {
  const discount = values.discount.trim();

  return {
    name: values.name.trim(),
    description: values.description.trim(),
    quantity: Number(values.quantity.trim()),
    price: Number(values.price.trim()),
    discount: discount === "" ? null : Number(discount),
    category: values.category,
    currency: values.currency,
    previewImage: values.previewImage.trim(),
    images: values.images
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== ""),
  };
};

export const formToUpdateInput = (
  values: SellerProductForm,
  product: SellerProduct,
): SellerProductUpdateInput => ({
  ...formToInput(values),
  updatedAt: product.updatedAt,
});

export const sellerProductPathWithReturn = (
  path: string,
  returnTo: string,
): string => {
  const query = returnTo.split("?")[1] ?? "";

  return query === "" ? path : `${path}?${query}`;
};
