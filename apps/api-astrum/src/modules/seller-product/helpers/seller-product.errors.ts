import { AppError } from "../../../common/helpers/appError";
import { SELLER_PRODUCT_ERROR_CODES } from "../constants/seller-product.constants";

export const sellerNotAssigned = (): AppError =>
  new AppError(
    403,
    SELLER_PRODUCT_ERROR_CODES.sellerNotAssigned,
    "No business is assigned to this seller.",
  );

export const productNotFound = (): AppError =>
  new AppError(
    404,
    SELLER_PRODUCT_ERROR_CODES.notFound,
    "Product not found",
  );

export const productChanged = (): AppError =>
  new AppError(
    409,
    SELLER_PRODUCT_ERROR_CODES.changed,
    "The product changed since it was loaded. Reload it and try again.",
  );

export const productIncomplete = (field: string): AppError =>
  new AppError(
    422,
    SELLER_PRODUCT_ERROR_CODES.incomplete,
    `The product cannot be published because ${field} is missing.`,
    { property: field },
  );

export const productNotPublished = (): AppError =>
  new AppError(
    409,
    SELLER_PRODUCT_ERROR_CODES.notPublished,
    "Only a published product can be withdrawn.",
  );

export const invalidQueryParam = (
  property: string,
  message: string,
): AppError =>
  new AppError(400, SELLER_PRODUCT_ERROR_CODES.invalidQuery, message, {
    property,
  });

export const invalidSearchQuery = (message: string): AppError =>
  invalidQueryParam("search_query", message);

export const invalidStateQuery = (): AppError =>
  invalidQueryParam(
    "state",
    "The state parameter must be one of draft, published, withdrawn.",
  );
