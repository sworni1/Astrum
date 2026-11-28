"use client";

import useSWRMutation from "swr/mutation";
import type {
  SellerProduct,
  SellerProductInput,
} from "@/common/types/sellerProduct.types";
import { useFetcher } from "@/hooks/useFetcher";
import { useRevalidateSellerProducts } from "./useSellerProducts";

export interface UseCreateSellerProductReturn {
  createProduct: (input: SellerProductInput) => Promise<SellerProduct>;
  isSubmitting: boolean;
  error: unknown;
}

export const useCreateSellerProduct = (): UseCreateSellerProductReturn => {
  const { postItem } = useFetcher();
  const revalidate = useRevalidateSellerProducts();

  const { trigger, isMutating, error } = useSWRMutation<
    SellerProduct,
    unknown,
    string,
    SellerProductInput
  >("/seller/products", postItem);

  const createProduct = async (
    input: SellerProductInput,
  ): Promise<SellerProduct> => {
    const created = await trigger(input);
    await revalidate();
    return created;
  };

  return { createProduct, isSubmitting: isMutating, error };
};
