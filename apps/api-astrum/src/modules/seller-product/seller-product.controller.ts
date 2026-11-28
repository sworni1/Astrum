import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { handleErrors } from "../../common/helpers/errorHandler";
import type { AuthenticatedUserRequest } from "../../common/types/jwt.payload";
import {
  readSellerSearch,
  readSellerState,
} from "./helpers/seller-product-state.helpers";
import { SellerProductService } from "./seller-product.service";

const sellerProductService = new SellerProductService();

export class SellerProductController {
  async list(req: Request, res: Response) {
    try {
      const { userId } = req as AuthenticatedUserRequest;

      const result = await sellerProductService.list(
        userId,
        {
          search: readSellerSearch(req.query.search_query),
          state: readSellerState(req.query.state),
        },
        req.query.page,
        req.query.limit,
      );

      res.status(StatusCodes.OK).json(result);
    } catch (err) {
      handleErrors(res, err);
    }
  }

  async create(req: Request, res: Response) {
    try {
      const { userId } = req as AuthenticatedUserRequest;
      const product = await sellerProductService.create(userId, req.body);

      res.status(StatusCodes.CREATED).json(product);
    } catch (err) {
      handleErrors(res, err);
    }
  }

  async update(req: Request, res: Response) {
    try {
      const { userId } = req as AuthenticatedUserRequest;
      const product = await sellerProductService.update(
        userId,
        req.params.productId as string,
        req.body,
      );

      res.status(StatusCodes.OK).json(product);
    } catch (err) {
      handleErrors(res, err);
    }
  }

  async publish(req: Request, res: Response) {
    try {
      const { userId } = req as AuthenticatedUserRequest;
      const product = await sellerProductService.publish(
        userId,
        req.params.productId as string,
      );

      res.status(StatusCodes.OK).json(product);
    } catch (err) {
      handleErrors(res, err);
    }
  }

  async withdraw(req: Request, res: Response) {
    try {
      const { userId } = req as AuthenticatedUserRequest;
      const product = await sellerProductService.withdraw(
        userId,
        req.params.productId as string,
      );

      res.status(StatusCodes.OK).json(product);
    } catch (err) {
      handleErrors(res, err);
    }
  }
}
