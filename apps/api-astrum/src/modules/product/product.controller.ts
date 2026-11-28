import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { handleErrors } from "../../common/helpers/errorHandler";
import { ownerForRead } from "../guest/guest.identity";
import {
  readQueryString,
  resolveCatalogueCategory,
} from "./helpers/product-query.helpers";
import { ProductService } from "./product.service";

const productService = new ProductService();

export class ProductController {
  async getProduct(req: Request, res: Response) {
    try {
      const productId = req.params.productId as string;

      const product = await productService.getProduct(
        ownerForRead(req),
        productId,
      );

      res.status(StatusCodes.OK).json(product);
    } catch (err) {
      handleErrors(res, err);
    }
  }

  async getRecommendations(req: Request, res: Response) {
    try {
      const products = await productService.getRecommendations(
        ownerForRead(req),
        readQueryString(req.query.cursor, "cursor"),
      );

      res.status(StatusCodes.OK).json(products);
    } catch (err) {
      handleErrors(res, err);
    }
  }

  async getCategoryProducts(req: Request, res: Response) {
    try {
      const category = resolveCatalogueCategory(
        req.params.category as string,
      );

      const filters = {
        category,
        search_query: readQueryString(req.query.search_query, "search_query"),
      };

      const products = await productService.getCategoryProducts(
        ownerForRead(req),
        filters,
        readQueryString(req.query.cursor, "cursor"),
      );

      res.status(StatusCodes.OK).json(products);
    } catch (err) {
      handleErrors(res, err);
    }
  }
}
