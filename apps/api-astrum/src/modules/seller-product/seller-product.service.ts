import type { Prisma } from "@astrum/db/client";
import { Currency, ProductStatus, ProductVisibility } from "@astrum/db/enums";
import { prisma } from "../../../lib/prisma";
import { invalidateProducts } from "../../cache/cache";
import { parsePagination } from "../../common/helpers/pagination";
import { logger } from "../../common/helpers/logger";
import {
  SELLER_PRODUCT_LIST_ORDER_BY,
  SELLER_PRODUCT_SELECT,
} from "./constants/seller-product.constants";
import type { CreateProductDto } from "./dto/create-product.dto";
import type { UpdateProductDto } from "./dto/update-product.dto";
import {
  invalidQueryParam,
  productChanged,
  productIncomplete,
  productNotFound,
  productNotPublished,
  sellerNotAssigned,
} from "./helpers/seller-product.errors";
import { changedFieldNames } from "./helpers/seller-product-payload.helpers";
import {
  missingPublishField,
  sellerStateOf,
  sellerStateWhere,
} from "./helpers/seller-product-state.helpers";
import { toSellerProductJson } from "./seller-product.mapper";
import type {
  SellerProductJson,
  SellerProductPage,
  SellerProductQuery,
  SellerProductRow,
} from "./types/seller-product.types";

const PAGE_INVALID = () =>
  invalidQueryParam("page", "The page parameter must be a positive integer.");

type WriteAction = "create" | "update" | "publish" | "withdraw";

export class SellerProductService {
  async list(
    userId: string,
    query: SellerProductQuery,
    pageInput?: unknown,
    limitInput?: unknown,
  ): Promise<SellerProductPage> {
    const business = await this.businessOf(userId);
    const { page, limit } = parsePagination(pageInput, limitInput, PAGE_INVALID);

    const where: Prisma.ProductWhereInput = {
      businessId: business.id,
      ...(query.search
        ? { name: { contains: query.search, mode: "insensitive" } }
        : {}),
      ...(query.state ? sellerStateWhere(query.state) : {}),
    };

    const [total, rows] = await prisma.$transaction([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy: SELLER_PRODUCT_LIST_ORDER_BY,
        skip: (page - 1) * limit,
        take: limit,
        select: SELLER_PRODUCT_SELECT,
      }),
    ]);

    return {
      products: rows.map((row) => toSellerProductJson(row)),
      total,
      page,
      limit,
    };
  }

  async create(
    userId: string,
    dto: CreateProductDto,
  ): Promise<SellerProductJson> {
    const business = await this.businessOf(userId);

    const created = await prisma.product.create({
      data: {
        businessId: business.id,
        name: dto.name,
        description: dto.description,
        quantity: dto.quantity,
        price: dto.price,
        discount: dto.discount ?? null,
        category: dto.category,
        currency: dto.currency ?? Currency.RUB,
        images: dto.images ?? [],
        previewImage: dto.previewImage,
        isOutOfStock: dto.quantity === 0,
        status: ProductStatus.Draft,
        visibility: ProductVisibility.Draft,
        publishedAt: null,
      },
      select: SELLER_PRODUCT_SELECT,
    });

    this.logWrite("create", userId, business.id, created.id, Object.keys(dto));

    return toSellerProductJson(created);
  }

  async update(
    userId: string,
    productId: string,
    dto: UpdateProductDto,
  ): Promise<SellerProductJson> {
    const business = await this.businessOf(userId);
    const stored = await this.findOwned(business.id, productId);

    const data: Prisma.ProductUpdateManyMutationInput = {
      name: dto.name,
      description: dto.description,
      quantity: dto.quantity,
      price: dto.price,
      category: dto.category,
      previewImage: dto.previewImage,
      isOutOfStock: dto.quantity === 0,
      ...(dto.discount !== undefined ? { discount: dto.discount } : {}),
      ...(dto.currency !== undefined ? { currency: dto.currency } : {}),
      ...(dto.images !== undefined ? { images: dto.images } : {}),
    };

    const { count } = await prisma.product.updateMany({
      where: {
        id: productId,
        businessId: business.id,
        updatedAt: new Date(dto.updatedAt),
      },
      data,
    });

    if (count === 0) {
      await this.findOwned(business.id, productId);
      throw productChanged();
    }

    const updated = await this.findOwned(business.id, productId);

    await invalidateProducts([productId]);
    this.logWrite(
      "update",
      userId,
      business.id,
      productId,
      changedFieldNames(
        dto as unknown as Record<string, unknown>,
        stored as unknown as Record<string, unknown>,
      ),
    );

    return toSellerProductJson(updated);
  }

  async publish(
    userId: string,
    productId: string,
  ): Promise<SellerProductJson> {
    const business = await this.businessOf(userId);
    const stored = await this.findOwned(business.id, productId);

    if (sellerStateOf(stored) === "published") {
      return toSellerProductJson(stored);
    }

    const missing = missingPublishField(stored);

    if (missing !== null) {
      throw productIncomplete(missing);
    }

    await prisma.product.updateMany({
      where: { id: productId, businessId: business.id },
      data: {
        status: ProductStatus.Published,
        visibility: ProductVisibility.Public,
        publishedAt: stored.publishedAt ?? new Date(),
        isOutOfStock: stored.quantity === 0,
      },
    });

    const updated = await this.findOwned(business.id, productId);

    await invalidateProducts([productId]);
    this.logWrite("publish", userId, business.id, productId, [
      "status",
      "visibility",
      "publishedAt",
    ]);

    return toSellerProductJson(updated);
  }

  async withdraw(
    userId: string,
    productId: string,
  ): Promise<SellerProductJson> {
    const business = await this.businessOf(userId);
    const stored = await this.findOwned(business.id, productId);
    const state = sellerStateOf(stored);

    if (state === "draft") {
      throw productNotPublished();
    }

    if (state === "withdrawn") {
      return toSellerProductJson(stored);
    }

    await prisma.product.updateMany({
      where: { id: productId, businessId: business.id },
      data: {
        status: ProductStatus.Discontinued,
        visibility: ProductVisibility.Private,
        isOutOfStock: stored.quantity === 0,
      },
    });

    const updated = await this.findOwned(business.id, productId);

    await invalidateProducts([productId]);
    this.logWrite("withdraw", userId, business.id, productId, [
      "status",
      "visibility",
    ]);

    return toSellerProductJson(updated);
  }

  private async businessOf(userId: string): Promise<{ id: string }> {
    const business = await prisma.business.findUnique({
      where: { ownerUserId: userId },
      select: { id: true },
    });

    if (!business) {
      throw sellerNotAssigned();
    }

    return business;
  }

  private async findOwned(
    businessId: string,
    productId: string,
  ): Promise<SellerProductRow> {
    const row = await prisma.product.findFirst({
      where: { id: productId, businessId },
      select: SELLER_PRODUCT_SELECT,
    });

    if (!row) {
      throw productNotFound();
    }

    return row;
  }

  private logWrite(
    action: WriteAction,
    actorId: string,
    businessId: string,
    productId: string,
    changedFields: string[],
  ): void {
    logger.info({
      event: "seller.product.written",
      actorId,
      productId,
      businessId,
      action,
      changedFields,
    });
  }
}
