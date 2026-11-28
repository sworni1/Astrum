"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatMoney } from "@/common/helpers/money";
import type { Currency } from "@/common/types/product.types";

type Props = {
  name: string;
  price: string;
  currency: Currency;
  quantity: string;
  previewImage: string;
};

const ProductPreviewCard = ({
  name,
  price,
  currency,
  quantity,
  previewImage,
}: Props) => {
  const t = useTranslations("sellerProducts");
  const locale = useLocale();
  const amount = Number(price);
  const isOutOfStock = quantity.trim() === "0";
  const showsImage = previewImage.trim() !== "";

  return (
    <aside className="rounded-group border border-border bg-card p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {t("form.preview.title")}
      </p>

      <div className="mt-3 aspect-square overflow-hidden rounded-lg border border-border bg-muted">
        {showsImage ? (
          <img
            src={previewImage}
            alt=""
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-sm text-muted-foreground">
            {t("form.preview.noImage")}
          </div>
        )}
      </div>

      <p className="mt-3 truncate font-medium">{name || "—"}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">
        {Number.isFinite(amount) && amount > 0
          ? formatMoney(amount, currency, locale)
          : "—"}
      </p>
      {isOutOfStock ? (
        <p className="mt-1 text-sm text-destructive-soft">
          {t("form.preview.outOfStock")}
        </p>
      ) : null}
    </aside>
  );
};

export default ProductPreviewCard;
