"use client";

import useSWRMutation from "swr/mutation";
import type { SellerProduct } from "@/common/types/sellerProduct.types";
import { useFetcher } from "@/hooks/useFetcher";
import { useRevalidateSellerProducts } from "./useSellerProducts";

export interface UseSellerProductStateReturn {
  publish: () => Promise<SellerProduct>;
  withdraw: () => Promise<SellerProduct>;
  isPublishing: boolean;
  isWithdrawing: boolean;
}

export const useSellerProductState = (
  productId: string,
): UseSellerProductStateReturn => {
  const { postItem } = useFetcher();
  const revalidate = useRevalidateSellerProducts();

  const publishMutation = useSWRMutation<
    SellerProduct,
    unknown,
    string,
    undefined
  >(`/seller/products/${productId}/publish`, postItem);
  const withdrawMutation = useSWRMutation<
    SellerProduct,
    unknown,
    string,
    undefined
  >(`/seller/products/${productId}/withdraw`, postItem);

  const publish = async (): Promise<SellerProduct> => {
    const updated = await publishMutation.trigger();
    await revalidate();
    return updated;
  };

  const withdraw = async (): Promise<SellerProduct> => {
    const updated = await withdrawMutation.trigger();
    await revalidate();
    return updated;
  };

  return {
    publish,
    withdraw,
    isPublishing: publishMutation.isMutating,
    isWithdrawing: withdrawMutation.isMutating,
  };
};
