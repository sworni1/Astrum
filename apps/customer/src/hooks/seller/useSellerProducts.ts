"use client";

import { useCallback } from "react";
import { useSWRConfig } from "swr";
import useSWR, { type KeyedMutator } from "swr";
import type {
  SellerProductPage,
  SellerProductState,
} from "@/common/types/sellerProduct.types";
import { useFetcher } from "@/hooks/useFetcher";
import { type SellerErrorKind, sellerErrorKind } from "./sellerError";

export const SELLER_PRODUCTS_PAGE_SIZE = 20;

export type SellerProductsFilters = {
  page?: number;
  search?: string;
  state?: SellerProductState | "all";
};

export type SellerProductsKey = [
  "seller/products",
  {
    page: number;
    limit: number;
    search: string;
    state: SellerProductState | "all";
  },
];

export const sellerProductsKey = (
  filters: SellerProductsFilters = {},
): SellerProductsKey => [
  "seller/products",
  {
    page: filters.page ?? 1,
    limit: SELLER_PRODUCTS_PAGE_SIZE,
    search: filters.search?.trim() ?? "",
    state: filters.state ?? "all",
  },
];

const sellerProductsQuery = (key: SellerProductsKey): string => {
  const [, params] = key;
  const query = new URLSearchParams();
  query.set("page", String(params.page));
  query.set("limit", String(params.limit));

  if (params.search !== "") {
    query.set("search_query", params.search);
  }

  if (params.state !== "all") {
    query.set("state", params.state);
  }

  return `/seller/products?${query.toString()}`;
};

const SELLER_PRODUCTS_CONFIG = {
  keepPreviousData: true,
  revalidateOnFocus: false,
  revalidateOnReconnect: true,
  shouldRetryOnError: false,
} as const;

export interface UseSellerProductsReturn {
  page: SellerProductPage | undefined;
  error: unknown;
  kind: SellerErrorKind;
  isLoading: boolean;
  isValidating: boolean;
  mutate: KeyedMutator<SellerProductPage>;
}

export const useSellerProducts = (
  filters: SellerProductsFilters = {},
): UseSellerProductsReturn => {
  const { getData } = useFetcher();

  const fetcher = useCallback(
    async (key: SellerProductsKey) => await getData(sellerProductsQuery(key)),
    [getData],
  );

  const { data, error, isLoading, isValidating, mutate } = useSWR<
    SellerProductPage,
    unknown,
    SellerProductsKey
  >(sellerProductsKey(filters), fetcher, SELLER_PRODUCTS_CONFIG);

  return {
    page: data,
    error: error ?? null,
    kind: sellerErrorKind(error),
    isLoading,
    isValidating,
    mutate,
  };
};

export const useRevalidateSellerProducts = (): (() => Promise<unknown>) => {
  const { mutate } = useSWRConfig();

  return useCallback(
    async () =>
      await mutate(
        (key) =>
          Array.isArray(key) && key[0] === "seller/products",
        undefined,
        { revalidate: true },
      ),
    [mutate],
  );
};
