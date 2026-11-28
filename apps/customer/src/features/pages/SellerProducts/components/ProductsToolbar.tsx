"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import FilterTabs, { type FilterTabItem } from "@/features/general/FilterTabs";
import { TOOLBAR } from "@/features/general/lib/screenStyles";
import SearchField from "@/features/general/SearchField";
import type { SellerProductState } from "@/common/types/sellerProduct.types";
import { SELLER_PRODUCT_STATE_OPTIONS } from "@/features/pages/SellerProducts/lib/productState";

type Props = {
  state: SellerProductState | "all";
  query: string;
  queryIsBusy: boolean;
  returnTo: string;
  onSelect: (state: SellerProductState | "all") => void;
  onQueryChange: (value: string) => void;
};

type StateLabelKey =
  | "states.all"
  | "states.draft"
  | "states.published"
  | "states.withdrawn";

const stateLabelKey = (state: SellerProductState | "all"): StateLabelKey => {
  switch (state) {
    case "all":
      return "states.all";
    case "draft":
      return "states.draft";
    case "published":
      return "states.published";
    case "withdrawn":
      return "states.withdrawn";
  }
};

const ProductsToolbar = ({
  state,
  query,
  queryIsBusy,
  returnTo,
  onSelect,
  onQueryChange,
}: Props) => {
  const t = useTranslations("sellerProducts");

  const tabs: FilterTabItem[] = SELLER_PRODUCT_STATE_OPTIONS.map((option) => ({
    id: option,
    label: t(stateLabelKey(option)),
  }));

  return (
    <div className={TOOLBAR}>
      <FilterTabs
        items={tabs}
        currentId={state}
        onChange={(id) => onSelect(id as SellerProductState | "all")}
        label={t("filters.label")}
      />

      <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
        <SearchField
          value={query}
          busy={queryIsBusy}
          placeholder={t("search.placeholder")}
          label={t("search.label")}
          onChange={onQueryChange}
        />
        <Button asChild size="lg" className="h-10 gap-2 px-4">
          <Link href={`/seller/products/new?${returnTo.split("?")[1] ?? ""}`}>
            <Plus size={16} aria-hidden />
            {t("newProduct")}
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default ProductsToolbar;
