import { Router } from "express";
import { requireActiveAccount } from "../../middlewares/requireActiveAccount";
import { validateDto } from "../../middlewares/validateDto";
import { CreateProductDto } from "./dto/create-product.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { SellerProductController } from "./seller-product.controller";

const sellerProductController = new SellerProductController();

const sellerProductRoutes: Router = Router();

sellerProductRoutes.use(requireActiveAccount);

sellerProductRoutes.get("/", sellerProductController.list);
sellerProductRoutes.post(
  "/",
  validateDto(CreateProductDto),
  sellerProductController.create,
);
sellerProductRoutes.patch(
  "/:productId",
  validateDto(UpdateProductDto),
  sellerProductController.update,
);
sellerProductRoutes.post(
  "/:productId/publish",
  sellerProductController.publish,
);
sellerProductRoutes.post(
  "/:productId/withdraw",
  sellerProductController.withdraw,
);

export default sellerProductRoutes;
