import { Suspense } from "react";
import SellerProducts from "@/features/pages/SellerProducts";

const page = () => {
  return (
    <Suspense fallback={null}>
      <SellerProducts />
    </Suspense>
  );
};

export default page;
