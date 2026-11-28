import axios from "axios";

export type FieldErrors = Record<string, string>;

type DtoError = {
  property?: unknown;
  constraints?: Record<string, unknown>;
};

const dtoErrors = (error: unknown): DtoError[] => {
  if (!axios.isAxiosError(error)) {
    return [];
  }

  const data: unknown = error.response?.data;

  if (typeof data !== "object" || data === null) {
    return [];
  }

  const { errors } = data as { errors?: unknown };

  return Array.isArray(errors) ? (errors as DtoError[]) : [];
};

type Translate = (key: string) => string;

const messageFor = (
  property: string,
  constraints: Record<string, unknown> | undefined,
  t: Translate,
): string => {
  const keys = Object.keys(constraints ?? {});

  if (property === "name") {
    if (keys.includes("maxLength")) {
      return t("nameTooLong");
    }
    return t("nameTooShort");
  }

  if (property === "description") {
    if (keys.includes("maxLength")) {
      return t("descriptionTooLong");
    }
    return t("descriptionTooShort");
  }

  if (property === "quantity") {
    return t("quantityInvalid");
  }

  if (property === "price") {
    return t("priceInvalid");
  }

  if (property === "discount") {
    return t("discountInvalid");
  }

  if (property === "previewImage") {
    return keys.includes("isNotEmpty")
      ? t("previewRequired")
      : t("previewInvalid");
  }

  if (property === "images") {
    return t("imagesInvalid");
  }

  return t("fieldInvalid");
};

export const fieldErrorsFrom = (
  error: unknown,
  t: Translate,
): FieldErrors =>
  dtoErrors(error).reduce<FieldErrors>((result, item) => {
    if (typeof item.property !== "string") {
      return result;
    }

    return {
      ...result,
      [item.property]: messageFor(item.property, item.constraints, t),
    };
  }, {});
