package com.ziba.model;

import java.util.EnumSet;
import java.util.Set;

/**
 * Estados de una orden y los cambios permitidos entre ellos.
 *
 * <p>PENDING_PAYMENT → PAID | CANCELLED; PAID → SHIPPED | DELIVERED | CANCELLED;
 * SHIPPED → DELIVERED. DELIVERED y CANCELLED son finales.</p>
 */
public enum OrderStatus {
    PENDING_PAYMENT, PAID, SHIPPED, DELIVERED, CANCELLED;

    public Set<OrderStatus> allowedNext() {
        return switch (this) {
            case PENDING_PAYMENT -> EnumSet.of(PAID, CANCELLED);
            case PAID -> EnumSet.of(SHIPPED, DELIVERED, CANCELLED);
            case SHIPPED -> EnumSet.of(DELIVERED);
            case DELIVERED, CANCELLED -> EnumSet.noneOf(OrderStatus.class);
        };
    }

    public boolean canChangeTo(OrderStatus next) {
        return allowedNext().contains(next);
    }
}
