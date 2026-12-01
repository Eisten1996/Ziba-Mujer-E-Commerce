import { environment } from '../../environments/environment';
import { formatSoles } from './format';
import { DELIVERY_LABEL, Order } from './models';

/** Mensaje para confirmar el pedido con la tienda por WhatsApp. */
export function orderWhatsappUrl(order: Order): string {
  const lines = [
    `¡Hola Zibá! 💕 Acabo de hacer el pedido *${order.orderCode}*`,
    '',
    ...order.items.map((i) => `• ${i.quantity} × ${i.productName} (${i.colorName}) — ${formatSoles(i.subtotal)}`),
    '',
    `*Total: ${formatSoles(order.total)}*`,
    `Entrega: ${DELIVERY_LABEL[order.deliveryMethod]}${order.deliveryAddress ? ' — ' + order.deliveryAddress : ''}${order.district ? ', ' + order.district : ''}`,
    `Nombre: ${order.customerName}`,
    '',
    '¿Me confirman para hacer el pago? 🙌',
  ];
  return `https://wa.me/${environment.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}

/** Desde el panel: escribir a la clienta sobre su pedido. */
export function customerWhatsappUrl(order: Pick<Order, 'orderCode' | 'customerName' | 'customerPhone' | 'total'>): string {
  const first = order.customerName.split(' ')[0];
  const text = `¡Hola ${first}! Te escribimos de Zibá Mujer 💕 por tu pedido ${order.orderCode} (total ${formatSoles(order.total)}).`;
  return `https://wa.me/51${order.customerPhone}?text=${encodeURIComponent(text)}`;
}

export function storeWhatsappUrl(text = '¡Hola Zibá! Quiero información sobre una cartera 💕'): string {
  return `https://wa.me/${environment.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
