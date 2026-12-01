package com.ziba.model;

/** Forma de entrega del pedido. */
public enum DeliveryMethod {
    /** Delivery a domicilio en Lima / Callao. */
    DELIVERY_LIMA,
    /** Envío a provincia por agencia (Shalom, Olva, etc.). */
    ENVIO_PROVINCIA,
    /** Recojo en punto de encuentro. */
    RECOJO
}
