import type { Currency, ProductCategory } from "./product.types";

export type SellerProductState = "draft" | "published" | "withdrawn";

export type SellerProduct = {
  id: string;
  businessId: string;
  name: string;
  description: string | null;
  quantity: number;
  price: number;
  discount: number | null;
  category: ProductCategory;
  currency: Currency;
  images: string[];
  previewImage: string;
  isOutOfStock: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  state: SellerProductState;
};

export type SellerProductPage = {
  products: SellerProduct[];
  total: number;
  page: number;
  limit: number;
};

export type SellerProductInput = {
  name: string;
  description: string;
  quantity: number;
  price: number;
  discount?: number | null;
  category: ProductCategory;
  currency: Currency;
  images: string[];
  previewImage: string;
};

export type SellerProductUpdateInput = SellerProductInput & {
  updatedAt: string;
};
