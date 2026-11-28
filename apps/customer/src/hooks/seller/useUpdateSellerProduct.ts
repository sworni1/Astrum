"use client";

import useSWRMutation from "swr/mutation";
import type {
  SellerProduct,
  SellerProductUpdateInput,
} from "@/common/types/sellerProduct.types";
import { useFetcher } from "@/hooks/useFetcher";
import { useRevalidateSellerProducts } from "./useSellerProducts";

export interface UseUpdateSellerProductReturn {
  updateProduct: (
    input: SellerProductUpdateInput,
  ) => Promise<SellerProduct>;
  isSubmitting: boolean;
  error: unknown;
}

export const useUpdateSellerProduct = (
  productId: string,
): UseUpdateSellerProductReturn => {
  const { patchItem } = useFetcher();
  const revalidate = useRevalidateSellerProducts();

  const { trigger, isMutating, error } = useSWRMutation<
    SellerProduct,
    unknown,
    string,
    SellerProductUpdateInput
  >(`/seller/products/${productId}`, patchItem);

  const updateProduct = async (
    input: SellerProductUpdateInput,
  ): Promise<SellerProduct> => {
    const updated = await trigger(input);
    await revalidate();
    return updated;
  };

  return { updateProduct, isSubmitting: isMutating, error };
};
