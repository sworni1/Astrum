import { Suspense } from "react";
import EditProduct from "@/features/pages/SellerProductForm/EditProduct";

const page = () => {
  return (
    <Suspense fallback={null}>
      <EditProduct />
    </Suspense>
  );
};

export default page;
