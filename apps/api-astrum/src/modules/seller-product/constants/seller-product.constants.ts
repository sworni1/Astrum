export const SELLER_PRODUCT_ERROR_CODES = {
  notFound: "PRODUCT_NOT_FOUND",
  sellerNotAssigned: "SELLER_NOT_ASSIGNED",
  changed: "PRODUCT_CHANGED",
  incomplete: "PRODUCT_INCOMPLETE",
  notPublished: "PRODUCT_NOT_PUBLISHED",
  invalidQuery: "PRODUCT_INVALID_QUERY",
} as const;

export const SELLER_PRODUCT_STATES = [
  "draft",
  "published",
  "withdrawn",
] as const;

export const SELLER_PRODUCT_MAX_SEARCH_LENGTH = 100;

export const SELLER_PRODUCT_MAX_IMAGES = 10;

export const SELLER_PRODUCT_LIST_ORDER_BY = [
  { updatedAt: "desc" as const },
  { id: "desc" as const },
];

export const SELLER_PRODUCT_SELECT = {
  id: true,
  businessId: true,
  name: true,
  description: true,
  quantity: true,
  price: true,
  discount: true,
  category: true,
  currency: true,
  images: true,
  previewImage: true,
  status: true,
  visibility: true,
  isOutOfStock: true,
  createdAt: true,
  updatedAt: true,
  publishedAt: true,
} as const;
