export type ItemInfo = {
  id: string;
  name: string;
  unit: string;
  volume: number;
  nutrients: string;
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
  itemInfoId: string;
  itemInfo: ItemInfo;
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
