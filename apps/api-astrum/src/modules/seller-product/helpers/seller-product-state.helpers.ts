import { ProductStatus, ProductVisibility } from "@astrum/db/enums";
import { SELLER_PRODUCT_STATES } from "../constants/seller-product.constants";
import type {
  SellerProductRow,
  SellerProductState,
} from "../types/seller-product.types";
import {
  invalidSearchQuery,
  invalidStateQuery,
} from "./seller-product.errors";

export const sellerStateOf = (row: {
  status: ProductStatus;
  visibility: ProductVisibility;
}): SellerProductState => {
  if (
    row.status === ProductStatus.Published &&
    row.visibility === ProductVisibility.Public
  ) {
    return "published";
  }

  if (row.status === ProductStatus.Draft) {
    return "draft";
  }

  return "withdrawn";
};

export const sellerStateWhere = (
  state: SellerProductState,
): Record<string, unknown> => {
  switch (state) {
    case "draft":
      return { status: ProductStatus.Draft };
    case "published":
      return {
        status: ProductStatus.Published,
        visibility: ProductVisibility.Public,
      };
    case "withdrawn":
      return {
        status: { not: ProductStatus.Draft },
        OR: [
          { status: { not: ProductStatus.Published } },
          { visibility: { not: ProductVisibility.Public } },
        ],
      };
  }
};

export const readSellerSearch = (value: unknown): string | undefined => {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw invalidSearchQuery(
      "The search_query parameter must carry a single value.",
    );
  }

  const trimmed = value.trim();

  if (trimmed === "") {
    return undefined;
  }

  if (trimmed.length > 100) {
    throw invalidSearchQuery(
      "The search_query parameter must be at most 100 characters.",
    );
  }

  return trimmed;
};

export const readSellerState = (value: unknown): SellerProductState | undefined => {
  if (value === undefined) {
    return undefined;
  }

  if (
    typeof value !== "string" ||
    !SELLER_PRODUCT_STATES.includes(value as SellerProductState)
  ) {
    throw invalidStateQuery();
  }

  return value as SellerProductState;
};

export const missingPublishField = (
  row: SellerProductRow,
): string | null => {
  if (row.name.trim() === "") {
    return "name";
  }

  if (row.description === null || row.description.trim() === "") {
    return "description";
  }

  if (typeof row.quantity !== "number") {
    return "quantity";
  }

  if (typeof row.price !== "number") {
    return "price";
  }

  if (!row.category) {
    return "category";
  }

  if (!row.currency) {
    return "currency";
  }

  if (row.previewImage.trim() === "") {
    return "previewImage";
  }

  return null;
};
