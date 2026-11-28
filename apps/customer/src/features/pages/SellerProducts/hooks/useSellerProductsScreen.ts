"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import {
  filtersFromSearchParams,
  sellerProductsPath,
  type SellerProductFiltersState,
} from "@/common/helpers/sellerProductFilters";
import { showLoadFailureOnce } from "@/common/helpers/showLoadFailureOnce";
import type {
  SellerProductPage,
  SellerProductState,
} from "@/common/types/sellerProduct.types";
import type { SellerErrorKind } from "@/hooks/seller/sellerError";
import { useSellerProducts } from "@/hooks/seller/useSellerProducts";

export const SELLER_PRODUCTS_SEARCH_DEBOUNCE_MS = 300;

export interface SellerProductsScreen {
  filters: SellerProductFiltersState;
  inputValue: string;
  setInputValue: (value: string) => void;
  selectState: (state: SellerProductState | "all") => void;
  setPageNumber: (page: number) => void;
  page: SellerProductPage | undefined;
  kind: SellerErrorKind;
  error: unknown;
  firstLoad: boolean;
  isValidating: boolean;
  failed: boolean;
  empty: "none" | "noProducts" | "noMatch";
  retry: () => void;
  returnTo: string;
}

export const useSellerProductsScreen = (): SellerProductsScreen => {
  const t = useTranslations("sellerProducts");
  const router = useRouter();
  const searchParams = useSearchParams();

  const filters = filtersFromSearchParams(searchParams);

  const currentSearch = filters.search;
  const currentState = filters.state;
  const [inputValue, setInputValue] = useState(currentSearch);

  useEffect(() => {
    setInputValue(currentSearch);
  }, [currentSearch]);

  useEffect(() => {
    const trimmed = inputValue.trim();

    if (trimmed === currentSearch) {
      return;
    }

    const timer = setTimeout(
      () => {
        router.replace(
          sellerProductsPath({ page: 1, search: trimmed, state: currentState }),
          { scroll: false },
        );
      },
      trimmed === "" ? 0 : SELLER_PRODUCTS_SEARCH_DEBOUNCE_MS,
    );

    return () => {
      clearTimeout(timer);
    };
  }, [inputValue, currentSearch, currentState, router]);

  const { page, error, kind, isLoading, isValidating, mutate } =
    useSellerProducts(filters);

  useEffect(() => {
    if (kind === "failure") {
      showLoadFailureOnce(error, t("states.failureTitle"));
    }
  }, [error, kind, t]);

  const failed = error !== null;
  const empty =
    failed || page === undefined
      ? "none"
      : page.products.length > 0
        ? "none"
        : filters.search !== "" || filters.state !== "all"
          ? "noMatch"
          : "noProducts";

  return {
    filters,
    inputValue,
    setInputValue,
    selectState: (state) => {
      router.replace(sellerProductsPath({ ...filters, page: 1, state }), {
        scroll: false,
      });
    },
    setPageNumber: (nextPage) => {
      router.replace(sellerProductsPath({ ...filters, page: nextPage }), {
        scroll: false,
      });
    },
    page,
    kind,
    error,
    firstLoad: isLoading && page === undefined,
    isValidating,
    failed,
    empty: isValidating && page === undefined ? "none" : empty,
    retry: () => {
      void mutate();
    },
    returnTo: sellerProductsPath(filters),
  };
};
