import type { SellerProductState } from "@/common/types/sellerProduct.types";

export const SELLER_PRODUCT_STATE_OPTIONS: Array<
  SellerProductState | "all"
> = ["all", "draft", "published", "withdrawn"];

export const stateBadgeClass: Record<SellerProductState, string> = {
  draft: "border-border bg-muted text-muted-foreground",
  published: "border-success/40 bg-success/10 text-success",
  withdrawn:
    "border-destructive-line bg-destructive-soft/10 text-destructive-soft",
};
