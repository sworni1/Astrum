"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  filtersFromSearchParams,
  returnToFromSearchParams,
} from "@/common/helpers/sellerProductFilters";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  HEADING,
  HEADING_MUTED,
  SCREEN_WRAPPER,
} from "@/features/general/lib/screenStyles";
import { StateScreen } from "@/features/pages/SellerOrders/StateScreen";
import { useSellerProducts } from "@/hooks/seller/useSellerProducts";
import ProductForm from "./components/ProductForm";

export default function EditProduct() {
  const t = useTranslations("sellerProducts");
  const params = useParams<{ productId: string }>();
  const searchParams = useSearchParams();
  const filters = filtersFromSearchParams(searchParams);
  const returnTo = returnToFromSearchParams(searchParams);

  const { page, kind, isLoading } = useSellerProducts(filters);

  if (kind === "notSeller") {
    return (
      <StateScreen
        title={t("states.notSellerTitle")}
        text={t("states.notSellerText")}
        action={
          <Button asChild>
            <Link href="/seller/onboarding">{t("states.notSellerAction")}</Link>
          </Button>
        }
      />
    );
  }

  if (isLoading && page === undefined) {
    return (
      <div className={SCREEN_WRAPPER}>
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-3 h-4 w-72" />
      </div>
    );
  }

  const product = page?.products.find((item) => item.id === params.productId);

  if (!product) {
    return (
      <div className={SCREEN_WRAPPER}>
        <h1 className={HEADING}>{t("form.notFoundTitle")}</h1>
        <p className={HEADING_MUTED}>{t("form.notFoundText")}</p>
        <Button asChild className="w-fit">
          <Link href={returnTo}>{t("form.back")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className={SCREEN_WRAPPER}>
      <div>
        <Link href={returnTo} className="text-sm text-muted-foreground">
          {t("form.back")}
        </Link>
        <h1 className={`${HEADING} mt-2`}>{t("form.editTitle")}</h1>
        <p className={`${HEADING_MUTED} mt-1`}>{t("form.subtitle")}</p>
      </div>

      <ProductForm product={product} returnTo={returnTo} />
    </div>
  );
}
