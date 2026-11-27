import type { Request } from 'express';

export type Role = 'customer' | 'admin';

export interface AuthUser {
  id: number;
  role: Role;
  name?: string;
  email?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export interface ProductImageRow {
  id: number;
  product_id: number;
  image_url: string;
  position: number;
  created_at?: string;
}

export interface ProductRow {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  image_url: string;
  badge: string | null;
  featured: number;
  active: number;
  brand?: string | null;
  sizes?: string | null;
  colors?: string | null;
  status?: 'draft' | 'published';
  import_batch?: number | null;
  images?: ProductImageRow[];
  category_name?: string;
  category_slug?: string;
  created_at?: string;
}

export interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  total?: number;
}
