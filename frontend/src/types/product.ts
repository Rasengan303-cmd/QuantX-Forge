export type Platform = "MT4" | "MT5" | "BOTH";
export type ProductStatus = "active" | "draft";

export interface ProductSummary {
  id: number;
  name: string;
  slug: string;
  image_url: string;
  summary: string;
  platform: Platform;
  version: string;
  images_json: string;
  ea_file_url: string | null;
  pricing_json: string;
  is_free: number;
  status: ProductStatus;
  created_at: string;
  updated_at: string;
}

export interface Product extends ProductSummary {
  blog_html: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiError {
  ok: false;
  error: string;
}

export interface ProductListResponse {
  ok: true;
  products: ProductSummary[];
  pagination: Pagination;
}

export interface AdminProductListResponse {
  ok: true;
  products: ProductSummary[];
}

export interface ProductResponse {
  ok: true;
  product: Product;
}

export interface UploadResult {
  ok: true;
  url: string;
  kind: "image" | "ea";
}

export interface AuthUserResponse {
  ok: true;
  user: { username: string };
}

export interface ProductPayload {
  name: string;
  slug: string;
  image_url: string;
  images: string[];
  summary: string;
  blog_html: string;
  platform: Platform;
  version: string;
  ea_file_url: string | null;
  pricing: Record<string, string | number>;
  is_free: boolean;
  status: ProductStatus;
}

export interface LeadPayload {
  name: string;
  email: string;
  phone: string;
  marketing_consent: boolean;
}

