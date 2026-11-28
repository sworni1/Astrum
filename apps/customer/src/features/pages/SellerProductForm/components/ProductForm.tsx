"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useMemo } from "react";
import { useForm } from "react-hook-form";
import { showToast } from "@/common/helpers/showToast";
import { Currency, ProductCategory } from "@/common/types/product.types";
import type { SellerProduct } from "@/common/types/sellerProduct.types";
import {
  sellerProductSchema,
  type SellerProductForm,
} from "@/common/zodSchemes/seller-product.scheme";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { sellerErrorCode } from "@/hooks/seller/sellerError";
import { useCreateSellerProduct } from "@/hooks/seller/useCreateSellerProduct";
import { useUpdateSellerProduct } from "@/hooks/seller/useUpdateSellerProduct";
import { fieldErrorsFrom } from "@/features/pages/SellerProductForm/lib/fieldErrors";
import {
  emptyProductForm,
  formToInput,
  formToUpdateInput,
  productToForm,
} from "@/features/pages/SellerProductForm/lib/productForm";
import ProductPreviewCard from "./ProductPreviewCard";

type Props = {
  product?: SellerProduct;
  returnTo: string;
};

const CATEGORIES = Object.values(ProductCategory);
const CURRENCIES = Object.values(Currency);

const isFormField = (value: string): value is keyof SellerProductForm =>
  [
    "name",
    "description",
    "quantity",
    "price",
    "discount",
    "category",
    "currency",
    "previewImage",
    "images",
  ].includes(value);

const ProductForm = ({ product, returnTo }: Props) => {
  const t = useTranslations("sellerProducts");
  const enums = useTranslations("enums");
  const router = useRouter();

  const validationMessage = useCallback(
    (key: string): string => t(`validation.${key}` as Parameters<typeof t>[0]),
    [t],
  );

  const schema = useMemo(
    () => sellerProductSchema(validationMessage),
    [validationMessage],
  );

  const form = useForm<SellerProductForm>({
    resolver: zodResolver(schema),
    defaultValues: product ? productToForm(product) : emptyProductForm,
    mode: "onChange",
  });

  const create = useCreateSellerProduct();
  const update = useUpdateSellerProduct(product?.id ?? "new");
  const isSubmitting =
    product !== undefined ? update.isSubmitting : create.isSubmitting;

  const values = form.watch();

  const submit = async (input: SellerProductForm) => {
    try {
      if (product) {
        await update.updateProduct(formToUpdateInput(input, product));
      } else {
        await create.createProduct(formToInput(input));
      }

      showToast({ title: t("form.savedToast"), type: "success" });
      router.push(returnTo);
    } catch (error) {
      const code = sellerErrorCode(error);

      if (code === "PRODUCT_CHANGED") {
        showToast({ title: t("errors.changed"), type: "warning" });
        return;
      }

      if (code === "PRODUCT_INCOMPLETE") {
        showToast({ title: t("errors.incomplete"), type: "warning" });
        return;
      }

      const fieldErrors = fieldErrorsFrom(error, validationMessage);

      if (Object.keys(fieldErrors).length > 0) {
        for (const [field, message] of Object.entries(fieldErrors)) {
          if (isFormField(field)) {
            form.setError(field, { message });
          }
        }
        return;
      }

      showToast({ title: t("errors.failure"), type: "error" });
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(submit)}
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
      >
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("form.fields.name")}</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ""} />
                </FormControl>
                <FormDescription>{t("form.hints.name")}</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("form.fields.description")}</FormLabel>
                <FormControl>
                  <Textarea {...field} value={field.value ?? ""} rows={4} />
                </FormControl>
                <FormDescription>{t("form.hints.description")}</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("form.fields.quantity")}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      inputMode="numeric"
                    />
                  </FormControl>
                  <FormDescription>{t("form.hints.quantity")}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("form.fields.price")}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      inputMode="decimal"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="discount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("form.fields.discount")}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      inputMode="decimal"
                    />
                  </FormControl>
                  <FormDescription>{t("form.hints.discount")}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("form.fields.currency")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CURRENCIES.map((currency) => (
                        <SelectItem key={currency} value={currency}>
                          {currency}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("form.fields.category")}</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {enums(`category.${category}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="previewImage"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("form.fields.previewImage")}</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ""} inputMode="url" />
                </FormControl>
                <FormDescription>
                  {t("form.hints.previewImage")}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="images"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("form.fields.images")}</FormLabel>
                <FormControl>
                  <Textarea {...field} value={field.value ?? ""} rows={4} />
                </FormControl>
                <FormDescription>{t("form.hints.images")}</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            type="submit"
            disabled={isSubmitting || !form.formState.isValid}
          >
            {isSubmitting ? t("form.submitting") : t("form.submit")}
          </Button>
        </div>

        <ProductPreviewCard
          name={values.name}
          price={values.price}
          currency={values.currency}
          quantity={values.quantity}
          previewImage={values.previewImage}
        />
      </form>
    </Form>
  );
};

export default ProductForm;
