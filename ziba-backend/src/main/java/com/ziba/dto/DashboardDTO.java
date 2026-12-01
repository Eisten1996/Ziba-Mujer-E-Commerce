package com.ziba.dto;

import java.math.BigDecimal;
import java.util.List;

/** Resumen del día para la portada del panel. */
public record DashboardDTO(
        long ordersToday,
        BigDecimal salesToday,
        BigDecimal salesMonth,
        long pendingPayment,
        long toShip,
        long liveOrdersToday,
        boolean liveActive,
        List<LowStock> lowStock,
        List<OrderSummaryDTO> recentOrders) {

    /** Color con 2 unidades o menos. */
    public record LowStock(String slug, int code, String productName, String colorName, int stock) {
    }
}
