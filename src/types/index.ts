export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  role: "CUSTOMER" | "ADMIN";
  status: "ACTIVE" | "BANNED";
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  discountPrice?: number | null;
  costPrice?: number;
  stock: number;
  images: string[];
  isActive: boolean;
  categoryId?: string | null;
  category?: Category | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
  id: string;
  orderNo: string;
  customerName: string;
  phone: string;
  district: string;
  address: string;
  deliveryZone: "INSIDE_DHAKA" | "OUTSIDE_DHAKA";
  deliveryCharge: number;
  subtotal: number;
  total: number;
  status: "PENDING" | "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  createdAt: string;
}

export interface BannerItem {
  id: string;
  title?: string | null;
  image: string;
  link?: string | null;
  isActive?: boolean;
}

export interface MarqueeItem {
  id: string;
  text: string;
  isActive?: boolean;
}

export interface AdminSummary {
  netCashInHand: number;
  totalExpense: number;
  totalInvestment: number;
  stockValue: number;
}