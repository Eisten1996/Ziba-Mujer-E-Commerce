package com.ziba.dto;

import com.ziba.model.DeliveryMethod;
import com.ziba.model.Orden;
import com.ziba.model.OrderStatus;
import com.ziba.model.SalesChannel;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Detalle completo de una orden. */
public record OrderDTO(
        String orderCode,
        OrderStatus status,
        Set<OrderStatus> allowedNext,
        SalesChannel channel,
        String customerName,
        String customerPhone,
        String tiktokUser,
        DeliveryMethod deliveryMethod,
        String deliveryAddress,
        String district,
        String notes,
        BigDecimal total,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<Item> items) {

    public record Item(
            UUID productId,
            int productCode,
            String productName,
            String colorName,
            String imageUrl,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal subtotal) {
    }

    public static OrderDTO from(Orden o) {
        return new OrderDTO(
                o.orderCode, o.status, o.status.allowedNext(), o.channel, o.customerName, o.customerPhone,
                o.tiktokUser, o.deliveryMethod, o.deliveryAddress, o.district, o.notes, o.total,
                o.createdAt, o.updatedAt,
                o.items.stream()
                        .map(i -> new Item(i.productoId, i.productCode, i.productName, i.colorName, i.imageUrl,
                                i.unitPrice, i.quantity, i.subtotal()))
                        .toList());
    }
}
