jest.mock("../../../../lib/prisma", () => ({
  prisma: {
    business: { findUnique: jest.fn() },
    product: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

jest.mock("../../../cache/cache", () => ({
  invalidateProducts: jest.fn(),
}));

import { prisma } from "../../../../lib/prisma";
import type { UpdateProductDto } from "../dto/update-product.dto";
import { SellerProductService } from "../seller-product.service";
import type { SellerProductRow } from "../types/seller-product.types";

const prismaMock = prisma as unknown as {
  business: { findUnique: jest.Mock };
  product: {
    findFirst: jest.Mock;
    findMany: jest.Mock;
    count: jest.Mock;
    updateMany: jest.Mock;
  };
  $transaction: jest.Mock;
};

const row = (overrides: Partial<SellerProductRow> = {}): SellerProductRow => ({
  id: "product-1",
  businessId: "shop-1",
  name: "Drill",
  description: "A useful power drill",
  quantity: 3,
  price: 19.99,
  discount: null,
  category: "Home" as SellerProductRow["category"],
  currency: "RUB" as SellerProductRow["currency"],
  images: [],
  previewImage: "https://cdn.test/drill.png",
  status: "Draft" as SellerProductRow["status"],
  visibility: "Draft" as SellerProductRow["visibility"],
  isOutOfStock: false,
  createdAt: new Date("2026-11-01T10:00:00.000Z"),
  updatedAt: new Date("2026-11-02T10:00:00.000Z"),
  publishedAt: null,
  ...overrides,
});

const updateDto = {
  name: "Drill",
  description: "A useful power drill",
  quantity: 3,
  price: 24.99,
  category: "Home",
  previewImage: "https://cdn.test/drill.png",
  updatedAt: "2026-11-02T10:00:00.000Z",
} as unknown as UpdateProductDto;

describe("SellerProductService.list", () => {
  beforeEach(() => jest.clearAllMocks());

  it("reads only the caller's shop, newest first, with total", async () => {
    prismaMock.business.findUnique.mockResolvedValue({ id: "shop-1" });
    prismaMock.product.count.mockResolvedValue(1);
    prismaMock.product.findMany.mockResolvedValue([row()]);
    prismaMock.$transaction.mockResolvedValue([1, [row()]]);

    const result = await new SellerProductService().list(
      "seller-1",
      { search: "dri", state: "draft" },
      "2",
      "10",
    );

    expect(prismaMock.product.count).toHaveBeenCalledWith({
      where: expect.objectContaining({
        businessId: "shop-1",
        name: { contains: "dri", mode: "insensitive" },
        status: "Draft",
      }),
    });
    expect(prismaMock.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 10, take: 10 }),
    );
    expect(result).toMatchObject({ total: 1, page: 2, limit: 10 });
    expect(result.products[0]?.state).toBe("draft");
  });
});

describe("SellerProductService.update", () => {
  beforeEach(() => jest.clearAllMocks());

  it("answers PRODUCT_CHANGED when the conflict token is stale (AC-6)", async () => {
    prismaMock.business.findUnique.mockResolvedValue({ id: "shop-1" });
    prismaMock.product.findFirst.mockResolvedValue(row());
    prismaMock.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      new SellerProductService().update("seller-1", "product-1", updateDto),
    ).rejects.toMatchObject({ status: 409, code: "PRODUCT_CHANGED" });
  });

  it("answers PRODUCT_NOT_FOUND for a product of another shop (AC-12)", async () => {
    prismaMock.business.findUnique.mockResolvedValue({ id: "shop-1" });
    prismaMock.product.findFirst.mockResolvedValue(null);

    await expect(
      new SellerProductService().update("seller-1", "product-1", updateDto),
    ).rejects.toMatchObject({ status: 404, code: "PRODUCT_NOT_FOUND" });
  });

  it("writes the derived stock flag, never the client one (AC-14)", async () => {
    prismaMock.business.findUnique.mockResolvedValue({ id: "shop-1" });
    prismaMock.product.findFirst
      .mockResolvedValueOnce(row())
      .mockResolvedValueOnce(row({ quantity: 0, isOutOfStock: true }));
    prismaMock.product.updateMany.mockResolvedValue({ count: 1 });

    await new SellerProductService().update("seller-1", "product-1", {
      ...updateDto,
      quantity: 0,
      isOutOfStock: false,
    } as unknown as UpdateProductDto);

    expect(prismaMock.product.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ isOutOfStock: true }),
      }),
    );
  });
});

describe("SellerProductService.publish", () => {
  beforeEach(() => jest.clearAllMocks());

  it("refuses an incomplete row naming the missing field (AC-8)", async () => {
    prismaMock.business.findUnique.mockResolvedValue({ id: "shop-1" });
    prismaMock.product.findFirst.mockResolvedValue(
      row({ description: null }),
    );

    await expect(
      new SellerProductService().publish("seller-1", "product-1"),
    ).rejects.toMatchObject({
      status: 422,
      code: "PRODUCT_INCOMPLETE",
      details: { property: "description" },
    });
    expect(prismaMock.product.updateMany).not.toHaveBeenCalled();
  });

  it("publishes a draft as the whole pair and stamps publishedAt (AC-7)", async () => {
    prismaMock.business.findUnique.mockResolvedValue({ id: "shop-1" });
    prismaMock.product.findFirst
      .mockResolvedValueOnce(row())
      .mockResolvedValueOnce(
        row({
          status: "Published" as SellerProductRow["status"],
          visibility: "Public" as SellerProductRow["visibility"],
          publishedAt: new Date("2026-11-28T10:00:00.000Z"),
        }),
      );
    prismaMock.product.updateMany.mockResolvedValue({ count: 1 });

    const result = await new SellerProductService().publish(
      "seller-1",
      "product-1",
    );

    expect(prismaMock.product.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "Published",
          visibility: "Public",
          publishedAt: expect.any(Date),
        }),
      }),
    );
    expect(result.state).toBe("published");
  });

  it("keeps publishedAt on a repeated publish (AC-11)", async () => {
    const publishedAt = new Date("2026-11-10T10:00:00.000Z");
    prismaMock.business.findUnique.mockResolvedValue({ id: "shop-1" });
    prismaMock.product.findFirst.mockResolvedValue(
      row({
        status: "Published" as SellerProductRow["status"],
        visibility: "Public" as SellerProductRow["visibility"],
        publishedAt,
      }),
    );

    const result = await new SellerProductService().publish(
      "seller-1",
      "product-1",
    );

    expect(prismaMock.product.updateMany).not.toHaveBeenCalled();
    expect(result.publishedAt).toEqual(publishedAt);
  });
});

describe("SellerProductService.withdraw", () => {
  beforeEach(() => jest.clearAllMocks());

  it("refuses a draft because the action means nothing there (AC-10)", async () => {
    prismaMock.business.findUnique.mockResolvedValue({ id: "shop-1" });
    prismaMock.product.findFirst.mockResolvedValue(row());

    await expect(
      new SellerProductService().withdraw("seller-1", "product-1"),
    ).rejects.toMatchObject({ status: 409, code: "PRODUCT_NOT_PUBLISHED" });
  });

  it("moves a published product to the private discontinued pair (AC-9)", async () => {
    prismaMock.business.findUnique.mockResolvedValue({ id: "shop-1" });
    prismaMock.product.findFirst
      .mockResolvedValueOnce(
        row({
          status: "Published" as SellerProductRow["status"],
          visibility: "Public" as SellerProductRow["visibility"],
        }),
      )
      .mockResolvedValueOnce(
        row({
          status: "Discontinued" as SellerProductRow["status"],
          visibility: "Private" as SellerProductRow["visibility"],
        }),
      );
    prismaMock.product.updateMany.mockResolvedValue({ count: 1 });

    const result = await new SellerProductService().withdraw(
      "seller-1",
      "product-1",
    );

    expect(prismaMock.product.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "Discontinued",
          visibility: "Private",
        }),
      }),
    );
    expect(result.state).toBe("withdrawn");
  });
});
