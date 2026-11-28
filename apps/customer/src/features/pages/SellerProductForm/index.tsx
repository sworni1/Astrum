"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { returnToFromSearchParams } from "@/common/helpers/sellerProductFilters";
import {
  HEADING,
  HEADING_MUTED,
  SCREEN_WRAPPER,
} from "@/features/general/lib/screenStyles";
import ProductForm from "./components/ProductForm";

export default function SellerProductForm() {
  const t = useTranslations("sellerProducts");
  const searchParams = useSearchParams();
  const returnTo = returnToFromSearchParams(searchParams);

  return (
    <div className={SCREEN_WRAPPER}>
      <div>
        <Link href={returnTo} className="text-sm text-muted-foreground">
          {t("form.back")}
        </Link>
        <h1 className={`${HEADING} mt-2`}>{t("form.title")}</h1>
        <p className={`${HEADING_MUTED} mt-1`}>{t("form.subtitle")}</p>
      </div>

      <ProductForm returnTo={returnTo} />
    </div>
  );
}
