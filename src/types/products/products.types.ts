/**
 * Chứa model form của Product resource demo.
 */

export interface Product {
  id: number;
  name: string;
  sku: string;
  description?: string;
  price: number;
  stockQuantity: number;
  active: boolean;
}

export interface ProductSearchValues {
  name?: string;
}
