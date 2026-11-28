import { sellerStateOf } from "./helpers/seller-product-state.helpers";
import type {
  SellerProductJson,
  SellerProductRow,
} from "./types/seller-product.types";

export const toSellerProductJson = (
  row: SellerProductRow,
): SellerProductJson => {
  const { status, visibility, ...rest } = row;

  return {
    ...rest,
    state: sellerStateOf({ status, visibility }),
  };
};
