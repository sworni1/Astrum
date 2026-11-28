import type { ProductStatus, ProductVisibility } from "@astrum/db/enums";
import { SELLER_PRODUCT_STATES } from "../constants/seller-product.constants";

export type SellerProductState = (typeof SELLER_PRODUCT_STATES)[number];

export type SellerProductRow = {
  id: string;
  businessId: string;
  name: string;
  description: string | null;
  quantity: number;
  price: number;
  discount: number | null;
  category: string;
  currency: string;
  images: string[];
  previewImage: string;
  status: ProductStatus;
  visibility: ProductVisibility;
  isOutOfStock: boolean;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
};

export type SellerProductJson = Omit<
  SellerProductRow,
  "status" | "visibility"
> & {
  state: SellerProductState;
};

export type SellerProductQuery = {
  search?: string;
  state?: SellerProductState;
};

export type SellerProductPage = {
  products: SellerProductJson[];
  total: number;
  page: number;
  limit: number;
};
