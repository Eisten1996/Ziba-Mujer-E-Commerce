package com.ziba.dto;

import com.ziba.model.Orden;
import com.ziba.model.OrderStatus;
import com.ziba.model.SalesChannel;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Fila del listado de órdenes del panel. */
public record OrderSummaryDTO(
        String orderCode,
        OrderStatus status,
        SalesChannel channel,
        String customerName,
        String customerPhone,
        String tiktokUser,
        BigDecimal total,
        int units,
        LocalDateTime createdAt) {

    public static OrderSummaryDTO from(Orden o) {
        return new OrderSummaryDTO(
                o.orderCode, o.status, o.channel, o.customerName, o.customerPhone, o.tiktokUser, o.total,
                o.items.stream().mapToInt(i -> i.quantity).sum(), o.createdAt);
    }
}
