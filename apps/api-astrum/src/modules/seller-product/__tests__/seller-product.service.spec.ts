jest.mock("../../../../lib/prisma", () => ({
  prisma: {
    business: { findUnique: jest.fn() },
    product: {
      create: jest.fn(),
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
import { AppError } from "../../../common/helpers/appError";
import type { CreateProductDto } from "../dto/create-product.dto";
import { SellerProductService } from "../seller-product.service";

const createProductDto = {
  name: "Drill",
  description: "A useful power drill",
  quantity: 3,
  price: 19.99,
  category: "Home",
  currency: "RUB",
  previewImage: "https://cdn.test/drill.png",
} as const;

describe("SellerProductService.create", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("uses the business assigned to the authenticated user and returns a draft (AC-1)", async () => {
    (prisma.business.findUnique as jest.Mock).mockResolvedValue({
      id: "owned-business",
    });
    (prisma.product.create as jest.Mock).mockImplementation(({ data }) =>
      Promise.resolve({
        ...data,
        id: "product-1",
        createdAt: new Date("2026-11-28T10:00:00.000Z"),
        updatedAt: new Date("2026-11-28T10:00:00.000Z"),
        publishedAt: null,
      }),
    );

    const result = await new SellerProductService().create(
      "seller-1",
      createProductDto as CreateProductDto,
    );

    expect(prisma.business.findUnique).toHaveBeenCalledWith({
      where: { ownerUserId: "seller-1" },
      select: { id: true },
    });
    expect(prisma.product.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        businessId: "owned-business",
        status: "Draft",
        visibility: "Draft",
        isOutOfStock: false,
        publishedAt: null,
      }),
      select: expect.any(Object),
    });
    expect(result.state).toBe("draft");
  });

  it("refuses creation when the user has no assigned business (AC-13)", async () => {
    (prisma.business.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      new SellerProductService().create(
        "seller-1",
        createProductDto as CreateProductDto,
      ),
    ).rejects.toMatchObject({
      status: 403,
      code: "SELLER_NOT_ASSIGNED",
    } satisfies Partial<AppError>);
    expect(prisma.product.create).not.toHaveBeenCalled();
  });
});
