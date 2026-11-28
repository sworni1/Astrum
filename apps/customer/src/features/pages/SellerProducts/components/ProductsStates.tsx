"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3];

export const ProductsSkeleton = () => {
  const t = useTranslations("sellerProducts");

  return (
    <div className="flex flex-col gap-4" aria-label={t("states.loadingLabel")}>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {ROWS.map((row) => (
          <div
            key={row}
            className="flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0"
          >
            <Skeleton className="size-10 rounded-lg" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="ml-auto h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
};

type EmptyProps = {
  kind: "noProducts" | "noMatch";
  newHref: string;
};

export const ProductsEmpty = ({ kind, newHref }: EmptyProps) => {
  const t = useTranslations("sellerProducts");

  return (
    <div className="rounded-xl border border-dashed border-border px-6 py-12 text-center">
      <h2 className="text-base font-semibold">
        {t(`empty.${kind}.title`)}
      </h2>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        {t(`empty.${kind}.text`)}
      </p>
      {kind === "noProducts" ? (
        <Button asChild className="mt-4">
          <Link href={newHref}>{t("newProduct")}</Link>
        </Button>
      ) : null}
    </div>
  );
};
