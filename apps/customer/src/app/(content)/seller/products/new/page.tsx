import { Suspense } from "react";
import SellerProductForm from "@/features/pages/SellerProductForm";

const page = () => {
  return (
    <Suspense fallback={null}>
      <SellerProductForm />
    </Suspense>
  );
};

export default page;
