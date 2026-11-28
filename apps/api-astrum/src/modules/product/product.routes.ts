import { Router } from "express";
import {
  productReviewLikesRouter,
  productReviewsRouter,
} from "../reviews/reviews.routes";
import { ProductController } from "./product.controller";

const productController = new ProductController();

const productRoutes: Router = Router();

productRoutes.get("/recommendations", productController.getRecommendations);
productRoutes.get(
  "/categories/:category",
  productController.getCategoryProducts,
);
productRoutes.get("/:productId", productController.getProduct);

productRoutes.use("/:productId/reviews", productReviewsRouter);

productRoutes.use("/:productId/review-likes", productReviewLikesRouter);

export default productRoutes;
