"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatMoney } from "@/common/helpers/money";
import type { SellerProduct } from "@/common/types/sellerProduct.types";
import { stateBadgeClass } from "@/features/pages/SellerProducts/lib/productState";
import ProductActions from "./ProductActions";

type Props = {
  products: SellerProduct[];
  returnTo: string;
};

const StateBadge = ({ state }: { state: SellerProduct["state"] }) => {
  const t = useTranslations("sellerProducts");

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${stateBadgeClass[state]}`}
    >
      {t(`states.${state}`)}
    </span>
  );
};

const ProductsTable = ({ products, returnTo }: Props) => {
  const t = useTranslations("sellerProducts");
  const enums = useTranslations("enums");
  const locale = useLocale();

  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-border bg-card sm:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                {t("columns.product")}
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                {t("columns.category")}
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                {t("columns.price")}
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                {t("columns.stock")}
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                {t("columns.state")}
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                {t("columns.actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr
                key={product.id}
                className="border-b border-border last:border-b-0"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={product.previewImage}
                      alt=""
                      width={40}
                      height={40}
                      className="size-10 rounded-lg border border-border object-cover"
                    />
                    <span className="font-medium">{product.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {enums(`category.${product.category}`)}
                </td>
                <td className="px-4 py-3 tabular-nums">
                  {formatMoney(product.price, product.currency, locale)}
                </td>
                <td className="px-4 py-3 tabular-nums">
                  {product.isOutOfStock
                    ? t("stock.out")
                    : t("stock.count", { count: product.quantity })}
                </td>
                <td className="px-4 py-3">
                  <StateBadge state={product.state} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end">
                    <ProductActions product={product} returnTo={returnTo} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col gap-3 sm:hidden">
        {products.map((product) => (
          <li
            key={product.id}
            className="rounded-xl border border-border bg-card p-4"
          >
            <div className="flex items-start gap-3">
              <img
                src={product.previewImage}
                alt=""
                width={48}
                height={48}
                className="size-12 shrink-0 rounded-lg border border-border object-cover"
              />
              <div className="min-w-0">
                <p className="truncate font-medium">{product.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {enums(`category.${product.category}`)}
                </p>
              </div>
              <div className="ml-auto">
                <StateBadge state={product.state} />
              </div>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">
                  {t("columns.price")}
                </dt>
                <dd className="tabular-nums">
                  {formatMoney(product.price, product.currency, locale)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  {t("columns.stock")}
                </dt>
                <dd className="tabular-nums">
                  {product.isOutOfStock
                    ? t("stock.out")
                    : t("stock.count", { count: product.quantity })}
                </dd>
              </div>
            </dl>

            <div className="mt-3">
              <ProductActions product={product} returnTo={returnTo} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
};

export default ProductsTable;
