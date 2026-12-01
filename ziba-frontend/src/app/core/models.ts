export type Category = 'BOLSOS' | 'MORRALES' | 'MOCHILAS' | 'SETS' | 'JOYERIA' | 'LLAVEROS';

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'BOLSOS', label: 'Bolsos' },
  { value: 'MORRALES', label: 'Morrales' },
  { value: 'MOCHILAS', label: 'Mochilas' },
  { value: 'SETS', label: 'Sets' },
  { value: 'JOYERIA', label: 'Joyería' },
  { value: 'LLAVEROS', label: 'Charms y llaveros' },
];

export function categoryLabel(c: Category): string {
  return CATEGORIES.find((x) => x.value === c)?.label ?? c;
}

export interface ProductColor {
  id: string;
  name: string;
  hex: string | null;
  stock: number;
}

export interface Product {
  id: string;
  code: number;
  slug: string;
  name: string;
  category: Category;
  brand: string | null;
  dimensions: string | null;
  includes: string | null;
  description: string | null;
  regularPrice: number | null;
  price: number;
  promoText: string | null;
  isNew: boolean;
  active: boolean;
  livePinned: boolean;
  totalStock: number;
  colors: ProductColor[];
  images: string[];
}

export interface Live {
  active: boolean;
  title: string | null;
  tiktokUser: string;
  tiktokUrl: string;
  startedAt: string | null;
  products: Product[];
}

export type OrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type SalesChannel = 'WEB' | 'TIKTOK_LIVE' | 'WHATSAPP';
export type DeliveryMethod = 'DELIVERY_LIMA' | 'ENVIO_PROVINCIA' | 'RECOJO';

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Pendiente de pago',
  PAID: 'Pagado',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};

export const CHANNEL_LABEL: Record<SalesChannel, string> = {
  WEB: 'Tienda web',
  TIKTOK_LIVE: 'Live TikTok',
  WHATSAPP: 'WhatsApp',
};

export const DELIVERY_LABEL: Record<DeliveryMethod, string> = {
  DELIVERY_LIMA: 'Delivery Lima / Callao',
  ENVIO_PROVINCIA: 'Envío a provincia (agencia)',
  RECOJO: 'Recojo en punto de encuentro',
};

export interface OrderItemRequest {
  productId: string;
  colorId: string;
  quantity: number;
}

export interface OrderRequest {
  customerName: string;
  customerPhone: string;
  tiktokUser?: string | null;
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string | null;
  district?: string | null;
  notes?: string | null;
  channel?: SalesChannel;
  items: OrderItemRequest[];
}

export interface OrderItem {
  productId: string | null;
  productCode: number;
  productName: string;
  colorName: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  orderCode: string;
  status: OrderStatus;
  allowedNext: OrderStatus[];
  channel: SalesChannel;
  customerName: string;
  customerPhone: string;
  tiktokUser: string | null;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  district: string | null;
  notes: string | null;
  total: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface OrderSummary {
  orderCode: string;
  status: OrderStatus;
  channel: SalesChannel;
  customerName: string;
  customerPhone: string;
  tiktokUser: string | null;
  total: number;
  units: number;
  createdAt: string;
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ApiError {
  status: number;
  error: string;
  message: string;
}
