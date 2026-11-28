"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

type Props = {
  page: number;
  total: number;
  limit: number;
  onBack: () => void;
  onNext: () => void;
};

const ProductsPager = ({ page, total, limit, onBack, onNext }: Props) => {
  const t = useTranslations("sellerProducts");
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <nav
      aria-label={t("pagination.label")}
      className="flex flex-wrap items-center justify-end gap-2"
    >
      <Button variant="outline" disabled={page <= 1} onClick={onBack}>
        {t("pagination.back")}
      </Button>
      <span className="text-sm text-muted-foreground">
        {t("pagination.pageOf", { page, totalPages })}
      </span>
      <Button variant="outline" disabled={page >= totalPages} onClick={onNext}>
        {t("pagination.next")}
      </Button>
    </nav>
  );
};

export default ProductsPager;
