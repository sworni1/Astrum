"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import FailureBlock from "@/features/general/FailureBlock";
import {
  HEADING,
  HEADING_MUTED,
  HEADING_ROW,
  SCREEN_WRAPPER,
} from "@/features/general/lib/screenStyles";
import { StateScreen } from "@/features/pages/SellerOrders/StateScreen";
import ProductsPager from "./components/ProductsPager";
import { ProductsEmpty, ProductsSkeleton } from "./components/ProductsStates";
import ProductsTable from "./components/ProductsTable";
import ProductsToolbar from "./components/ProductsToolbar";
import { sellerProductsPath } from "@/common/helpers/sellerProductFilters";
import { useSellerProductsScreen } from "./hooks/useSellerProductsScreen";

export default function SellerProducts() {
  const t = useTranslations("sellerProducts");
  const screen = useSellerProductsScreen();
  const page = screen.page;

  if (screen.kind === "notSeller") {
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

  if (screen.firstLoad) {
    return (
      <div className={SCREEN_WRAPPER}>
        <ProductsSkeleton />
      </div>
    );
  }

  const newHref = `/seller/products/new?${
    sellerProductsPath(screen.filters).split("?")[1] ?? ""
  }`;

  return (
    <div className={SCREEN_WRAPPER}>
      <div className={HEADING_ROW}>
        <div>
          <h1 className={HEADING}>{t("title")}</h1>
          <p className={HEADING_MUTED}>{t("subtitle")}</p>
        </div>
        {page === undefined || screen.failed ? null : (
          <p className={HEADING_MUTED}>{t("found", { count: page.total })}</p>
        )}
      </div>

      <ProductsToolbar
        state={screen.filters.state}
        query={screen.inputValue}
        queryIsBusy={screen.isValidating}
        returnTo={screen.returnTo}
        onSelect={screen.selectState}
        onQueryChange={screen.setInputValue}
      />

      {screen.failed ? (
        <FailureBlock
          title={t("states.failureTitle")}
          text={t("states.failureText")}
          retryLabel={t("retry")}
          onRetry={screen.retry}
        />
      ) : page === undefined ? (
        <ProductsSkeleton />
      ) : screen.empty !== "none" ? (
        <ProductsEmpty kind={screen.empty} newHref={newHref} />
      ) : (
        <>
          <ProductsTable products={page.products} returnTo={screen.returnTo} />
          <ProductsPager
            page={page.page}
            total={page.total}
            limit={page.limit}
            onBack={() => screen.setPageNumber(page.page - 1)}
            onNext={() => screen.setPageNumber(page.page + 1)}
          />
        </>
      )}
    </div>
  );
}
