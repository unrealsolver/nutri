export type Product = {
  id: string;
  name: string;
  unit: string;
  value: number;
  sku?: string | null;
  createdAt: Date;
  updatedAt: Date;
  nutrients: Nutrient[];
};

export type Nutrient = {
  id: string;
  productId: string;
  basis: string;
  value: number;
  unit: string;
  name: string;
  source?: string | null;
  std?: number | null;
  min?: number | null;
  max?: number | null;
  createdAt: Date;
  rv: string;
};

export type Span = {
  id: string;
  startDate: string;
  endDate: string;
  spanType: string;
  rate: number | null;
  volume: number | null;
};

export type InventoryItem = {
  id: string;
  productId: string;
  product: Product;
  volume: number | null;
  startDate: string;
  endDate: string | null;
  spans: Span[];
};

export type ExternalEntry = {
  id: string;
  date: string;
  name: string;
  nutrients: string;
};
