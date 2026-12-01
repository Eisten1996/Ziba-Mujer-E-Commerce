package com.ziba.model;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.panache.common.Parameters;
import io.quarkus.panache.common.Sort;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Pedido de una clienta, ya sea de la web o registrado durante un live. */
@Entity
@Table(name = "orden")
public class Orden extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(name = "order_code", nullable = false, unique = true, length = 20)
    public String orderCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    public OrderStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    public SalesChannel channel;

    @Column(name = "customer_name", nullable = false, length = 100)
    public String customerName;

    @Column(name = "customer_phone", nullable = false, length = 9)
    public String customerPhone;

    @Column(name = "tiktok_user", length = 40)
    public String tiktokUser;

    @Enumerated(EnumType.STRING)
    @Column(name = "delivery_method", nullable = false, length = 20)
    public DeliveryMethod deliveryMethod;

    @Column(name = "delivery_address", length = 200)
    public String deliveryAddress;

    @Column(length = 80)
    public String district;

    @Column(length = 300)
    public String notes;

    @Column(nullable = false, precision = 10, scale = 2)
    public BigDecimal total;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt;

    @OneToMany(mappedBy = "orden", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    public List<OrdenItem> items = new ArrayList<>();

    @PrePersist
    void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public static Optional<Orden> findByCode(String code) {
        return find("orderCode", code).firstResultOptional();
    }

    /** Página de órdenes, de la más reciente a la más antigua, con filtros opcionales. */
    public static PanacheQuery<Orden> search(OrderStatus status, SalesChannel channel, String text, int page, int size) {
        StringBuilder q = new StringBuilder("1 = 1");
        Parameters params = new Parameters();
        if (status != null) {
            q.append(" and status = :status");
            params.and("status", status);
        }
        if (channel != null) {
            q.append(" and channel = :channel");
            params.and("channel", channel);
        }
        if (text != null && !text.isBlank()) {
            q.append(" and (lower(customerName) like :text or customerPhone like :text"
                    + " or lower(orderCode) like :text or lower(coalesce(tiktokUser, '')) like :text)");
            params.and("text", "%" + text.trim().toLowerCase() + "%");
        }
        return find(q.toString(), Sort.descending("createdAt"), params.map()).page(page, size);
    }
}
