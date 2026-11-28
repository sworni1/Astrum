"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { showToast } from "@/common/helpers/showToast";
import type { SellerProduct } from "@/common/types/sellerProduct.types";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { sellerErrorCode } from "@/hooks/seller/sellerError";
import { useSellerProductState } from "@/hooks/seller/useSellerProductState";

type Props = {
  product: SellerProduct;
  returnTo: string;
};

const ProductActions = ({ product, returnTo }: Props) => {
  const t = useTranslations("sellerProducts");
  const { publish, withdraw, isPublishing, isWithdrawing } =
    useSellerProductState(product.id);

  const editHref = `/seller/products/${product.id}/edit?${
    returnTo.split("?")[1] ?? ""
  }`;

  const run = async (action: () => Promise<SellerProduct>) => {
    try {
      await action();
      showToast({ title: t("actions.savedToast"), type: "success" });
    } catch (error) {
      const code = sellerErrorCode(error);

      if (code === "PRODUCT_INCOMPLETE") {
        showToast({ title: t("errors.incomplete"), type: "warning" });
        return;
      }

      if (code === "PRODUCT_CHANGED") {
        showToast({ title: t("errors.changed"), type: "warning" });
        return;
      }

      showToast({ title: t("errors.failure"), type: "error" });
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild variant="outline" size="sm">
        <Link href={editHref}>{t("actions.edit")}</Link>
      </Button>

      {product.state === "published" ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={isWithdrawing}>
              {isWithdrawing ? t("actions.withdrawing") : t("actions.withdraw")}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("withdrawDialog.title")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("withdrawDialog.text")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("withdrawDialog.cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={() => void run(withdraw)}>
                {t("withdrawDialog.confirm")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : (
        <Button size="sm" disabled={isPublishing} onClick={() => void run(publish)}>
          {isPublishing ? t("actions.publishing") : t("actions.publish")}
        </Button>
      )}
    </div>
  );
};

export default ProductActions;
