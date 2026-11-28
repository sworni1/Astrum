import type { SellerProductState } from "@/common/types/sellerProduct.types";

export type SellerProductFiltersState = {
  page: number;
  search: string;
  state: SellerProductState | "all";
};

type SearchParamsLike = {
  get: (name: string) => string | null;
};

export const positivePage = (value: string | null): number => {
  const parsed = Number(value);

  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
};

export const parseSellerProductState = (
  value: string | null,
): SellerProductState | "all" =>
  value === "draft" || value === "published" || value === "withdrawn"
    ? value
    : "all";

export const filtersFromSearchParams = (
  searchParams: SearchParamsLike,
): SellerProductFiltersState => ({
  page: positivePage(searchParams.get("page")),
  search: searchParams.get("search")?.trim() ?? "",
  state: parseSellerProductState(searchParams.get("state")),
});

export const sellerProductsPath = ({
  page,
  search,
  state,
}: SellerProductFiltersState): string => {
  const params = new URLSearchParams();
  params.set("page", String(page));

  if (search !== "") {
    params.set("search", search);
  }

  if (state !== "all") {
    params.set("state", state);
  }

  return `/seller/products?${params.toString()}`;
};

export const returnToFromSearchParams = (
  searchParams: SearchParamsLike,
): string => sellerProductsPath(filtersFromSearchParams(searchParams));
