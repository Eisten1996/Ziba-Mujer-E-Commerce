package com.ziba.service;

import com.ziba.dto.OrderRequest;
import com.ziba.exception.BusinessValidationException;
import com.ziba.exception.ConflictException;
import com.ziba.model.DeliveryMethod;
import com.ziba.model.Orden;
import com.ziba.model.OrdenItem;
import com.ziba.model.OrderStatus;
import com.ziba.model.ProductoColor;
import com.ziba.model.SalesChannel;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.LockModeType;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Crea órdenes reservando el stock de cada color y gestiona sus cambios de estado.
 *
 * <p>El stock se descuenta al crear la orden (para que dos clientas del live no compren la misma
 * última unidad) y se devuelve si la orden se cancela.</p>
 */
@ApplicationScoped
public class OrderService {

    static final ZoneId LIMA = ZoneId.of("America/Lima");

    @Transactional
    public Orden create(OrderRequest req, SalesChannel channel) {
        validateDelivery(req);

        // Agrupar líneas repetidas del mismo color
        Map<UUID, Integer> qtyByColor = new LinkedHashMap<>();
        Map<UUID, UUID> productByColor = new HashMap<>();
        for (OrderRequest.Item item : req.items()) {
            qtyByColor.merge(item.colorId(), item.quantity(), Integer::sum);
            productByColor.put(item.colorId(), item.productId());
        }

        Orden orden = new Orden();
        orden.status = OrderStatus.PENDING_PAYMENT;
        orden.channel = channel;
        orden.customerName = req.customerName().trim();
        orden.customerPhone = req.customerPhone();
        orden.tiktokUser = normalizeTiktok(req.tiktokUser());
        orden.deliveryMethod = req.deliveryMethod();
        orden.deliveryAddress = blankToNull(req.deliveryAddress());
        orden.district = blankToNull(req.district());
        orden.notes = blankToNull(req.notes());
        orden.createdAt = LocalDateTime.now(LIMA);

        BigDecimal total = BigDecimal.ZERO;
        for (Map.Entry<UUID, Integer> e : qtyByColor.entrySet()) {
            ProductoColor color = ProductoColor.findById(e.getKey(), LockModeType.PESSIMISTIC_WRITE);
            if (color == null || !color.producto.id.equals(productByColor.get(e.getKey())) || !color.producto.active) {
                throw new NotFoundException("Uno de los productos ya no está disponible.");
            }
            int qty = e.getValue();
            if (qty > 20) {
                throw new BusinessValidationException("items: máximo 20 unidades por producto y color.");
            }
            if (color.stock < qty) {
                String quedan = color.stock == 0 ? "ya no quedan" : "solo quedan " + color.stock;
                throw new ConflictException("OUT_OF_STOCK",
                        color.producto.name + " (" + color.name + "): " + quedan + " unidades.");
            }
            color.stock -= qty;

            OrdenItem item = new OrdenItem();
            item.orden = orden;
            item.productoId = color.producto.id;
            item.colorId = color.id;
            item.productCode = color.producto.code;
            item.productName = color.producto.name;
            item.colorName = color.name;
            item.imageUrl = color.producto.coverUrl();
            item.unitPrice = color.producto.price;
            item.quantity = qty;
            orden.items.add(item);
            total = total.add(item.subtotal());
        }
        orden.total = total;
        orden.orderCode = nextCode(orden.createdAt.getYear());
        orden.persist();
        return orden;
    }

    @Transactional
    public Orden changeStatus(String code, OrderStatus next) {
        Orden orden = Orden.findByCode(code)
                .orElseThrow(() -> new NotFoundException("La orden " + code + " no existe."));
        if (!orden.status.canChangeTo(next)) {
            throw new ConflictException("ORDER_STATUS_CONFLICT",
                    "La orden está en " + orden.status + " y no puede pasar a " + next + ".");
        }
        if (next == OrderStatus.CANCELLED) {
            restock(orden);
        }
        orden.status = next;
        return orden;
    }

    private void restock(Orden orden) {
        for (OrdenItem item : orden.items) {
            if (item.colorId == null) {
                continue;
            }
            ProductoColor color = ProductoColor.findById(item.colorId, LockModeType.PESSIMISTIC_WRITE);
            if (color != null) {
                color.stock += item.quantity;
            }
        }
    }

    private static void validateDelivery(OrderRequest req) {
        if (req.deliveryMethod() != DeliveryMethod.RECOJO && (req.deliveryAddress() == null || req.deliveryAddress().isBlank())) {
            throw new BusinessValidationException("deliveryAddress: indica la dirección o la agencia de envío.");
        }
    }

    /** ZB-2026-0001, correlativo por año. */
    static String nextCode(int year) {
        String prefix = "ZB-" + year + "-";
        long count = Orden.count("orderCode like ?1", prefix + "%");
        return prefix + String.format("%04d", count + 1);
    }

    static String normalizeTiktok(String user) {
        if (user == null || user.isBlank()) {
            return null;
        }
        String u = user.trim();
        return u.startsWith("@") ? u.substring(1) : u;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
