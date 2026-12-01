
export type Activity =
  | "gym"
  | "outdoor"
  | "running"
  | "urban";

export type ProductType =
  | "polera"
  | "calza"
  | "short"
  | "poleron"
  | "cortaviento"
  | "chaqueta"
  | "accesorio";

export type ProductColor = {
  id: string;
  name: string;
  hex: string;
};

export type Size =
  | "XS"
  | "S"
  | "M"
  | "L"
  | "XL"
  | "XXL"
  | "UNICA";

export type Variant = {
  id: string;
  colorId: string;
  size: Size;
  stock: number;
};

export type ProductMeasurement = {
  size: Size;
  chest?: number;
  waist?: number;
  hip?: number;
  length?: number;
};

export type ProductLabel =
  | "nuevo"
  | "edicion-limitada"
  | "fundador"
  | "ninguno";

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  activities: Activity[];
  type: ProductType;
  material: string;
  care: string[];
  price: number;
  previousPrice?: number | undefined;
  colors: ProductColor[];
  sizes: Size[];
  variants: Variant[];
  images: string[];
  founderNote: string;
  label: ProductLabel;
  popularBase: number;
  rating: number;
  reviewCount: number;
  featured: boolean;
  active: boolean;
  createdAt?: string;
  measurements?: ProductMeasurement[];
};

export type Purchase = {
  id: string;
  productId: string;
  variantId: string;
  quantity: number;
  unitCost: number | null;
  supplier: string | null;
  createdAt: string;
  note?: string;
};

export type CartItem = {
  productId: string;
  variantId: string;
  quantity: number;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  rut: string;
  phone: string;
  addresses: Address[];
};

export type Address = {
  id: string;
  regionId: string;
  commune: string;
  street: string;
  number: string;
  department?: string;
  postalCode?: string;
  isDefault: boolean;
};

export type OrderStatus =
  | "pendiente"
  | "preparando"
  | "despachado"
  | "entregado"
  | "cancelado"
  | "devuelto";

export type Order = {
  id: string;
  number: string;
  customerId: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  paymentMethod: string;
  courier: string;
  shippingRegionId?: string;
  trackingCode: string;
  createdAt: string;
};

export type InteractionType =
  | "view"
  | "cart"
  | "purchase"
  | "recommendation_click";

export type AnalyticsEvent = {
  id: string;
  type: InteractionType;
  productId?: string;
  userId?: string;
  timestamp: string;
  source: "organic" | "social" | "email" | "ads";
  metadata?: Record<string, string | number | boolean>;
};

export type UserPreferences = {
  activities: Activity[];
  favoriteTypes: ProductType[];
  minPrice: number;
  maxPrice: number;
  onboardingCompleted: boolean;
};

export type RecommendationWeights = {
  content: number;
  collaborative: number;
  popularity: number;
};

export type Coupon = {
  code: string;
  type: "percentage" | "fixed" | "free_shipping";
  value: number;
  minimumPurchase: number;
  active: boolean;
  description: string;
};

export type Region = {
  id: string;
  name: string;
  comunas: string[];
};
