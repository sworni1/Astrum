import { z } from "zod";
import { Currency, ProductCategory } from "@/common/types/product.types";

export const SELLER_PRODUCT_MAX_IMAGES = 10;

type MessageFn = (key: string) => string;

const numberText = (value: string): number | null => {
  const trimmed = value.trim();

  if (trimmed === "") {
    return null;
  }

  const parsed = Number(trimmed);

  return Number.isFinite(parsed) ? parsed : null;
};

const isUrl = (value: string): boolean => {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

export const sellerProductSchema = (t: MessageFn) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(3, t("nameTooShort"))
      .max(100, t("nameTooLong")),
    description: z
      .string()
      .trim()
      .min(10, t("descriptionTooShort"))
      .max(1000, t("descriptionTooLong")),
    quantity: z
      .string()
      .trim()
      .refine(
        (value) => {
          const parsed = numberText(value);
          return parsed !== null && Number.isInteger(parsed) && parsed >= 0;
        },
        t("quantityInvalid"),
      ),
    price: z
      .string()
      .trim()
      .refine((value) => {
        const parsed = numberText(value);
        return parsed !== null && parsed > 0;
      }, t("priceInvalid")),
    discount: z
      .string()
      .trim()
      .refine((value) => {
        if (value === "") {
          return true;
        }
        const parsed = numberText(value);
        return parsed !== null && parsed >= 0;
      }, t("discountInvalid")),
    category: z.enum(
      Object.values(ProductCategory) as [ProductCategory, ...ProductCategory[]],
    ),
    currency: z.enum(
      Object.values(Currency) as [Currency, ...Currency[]],
    ),
    previewImage: z
      .string()
      .trim()
      .min(1, t("previewRequired"))
      .refine(isUrl, t("previewInvalid")),
    images: z.string().refine((value) => {
      const lines = value
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line !== "");

      if (lines.length > SELLER_PRODUCT_MAX_IMAGES) {
        return false;
      }

      return lines.every(isUrl);
    }, t("imagesInvalid")),
  });

export type SellerProductForm = z.infer<
  ReturnType<typeof sellerProductSchema>
>;
