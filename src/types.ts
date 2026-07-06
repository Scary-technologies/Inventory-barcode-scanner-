export interface Product {
  id: string;
  barcode: string;
  name: string;
  quantity: number;
  category?: string;
  price?: number;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryLog {
  id: string;
  barcode: string;
  productName: string;
  type: 'incoming' | 'outgoing';
  quantity: number;
  timestamp: string;
  operator?: string;
}

export interface BarcodeSettings {
  restrictLength: boolean;
  allowedLengths: number[];
  soundEnabled: boolean;
  scanMode: 'incoming' | 'outgoing';
}
