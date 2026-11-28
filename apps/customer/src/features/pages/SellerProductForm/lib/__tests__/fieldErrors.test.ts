import { describe, expect, it } from "vitest";
import { fieldErrorsFrom } from "@/features/pages/SellerProductForm/lib/fieldErrors";

const t = (key: string): string => key;

const dtoError = (entries: Array<[string, string[]]>) => ({
  isAxiosError: true,
  response: {
    data: {
      errors: entries.map(([property, keys]) => ({
        property,
        constraints: Object.fromEntries(keys.map((key) => [key, "raw"])),
      })),
    },
  },
});

describe("fieldErrorsFrom", () => {
  it("maps each DTO field to a message", () => {
    expect(
      fieldErrorsFrom(
        dtoError([
          ["name", ["minLength"]],
          ["previewImage", ["isUrl"]],
          ["images", ["arrayMaxSize"]],
        ]),
        t,
      ),
    ).toEqual({
      name: "nameTooShort",
      previewImage: "previewInvalid",
      images: "imagesInvalid",
    });
  });

  it("answers no field errors for a plain failure", () => {
    expect(fieldErrorsFrom(new Error("boom"), t)).toEqual({});
  });

  it("uses the short message when a name is too short", () => {
    expect(
      fieldErrorsFrom(dtoError([["name", ["minLength"]]]), t).name,
    ).toBe("nameTooShort");
    expect(
      fieldErrorsFrom(dtoError([["name", ["maxLength"]]]), t).name,
    ).toBe("nameTooLong");
  });
});
