/** Configuración de desarrollo (`ng serve`). En producción se reemplaza por `environment.prod.ts`. */
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080',
  /**
   * WhatsApp de la tienda en formato internacional sin "+" (51 + 9 dígitos).
   * PENDIENTE: reemplazar por el número real de Zibá Mujer.
   */
  whatsappNumber: '51900000000',
};
