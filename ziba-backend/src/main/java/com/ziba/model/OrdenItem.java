package com.ziba.model;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.util.UUID;

/** Línea de una orden, con una copia de los datos del producto al momento de la compra. */
@Entity
@Table(name = "orden_item")
public class OrdenItem extends PanacheEntityBase {

    @Id
    public UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "orden_id", nullable = false)
    public Orden orden;

    @Column(name = "producto_id")
    public UUID productoId;

    @Column(name = "color_id")
    public UUID colorId;

    @Column(name = "product_code", nullable = false)
    public int productCode;

    @Column(name = "product_name", nullable = false, length = 120)
    public String productName;

    @Column(name = "color_name", nullable = false, length = 40)
    public String colorName;

    @Column(name = "image_url", length = 500)
    public String imageUrl;

    @Column(name = "unit_price", nullable = false, precision = 8, scale = 2)
    public BigDecimal unitPrice;

    @Column(nullable = false)
    public int quantity;

    @PrePersist
    void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
    }

    public BigDecimal subtotal() {
        return unitPrice.multiply(BigDecimal.valueOf(quantity));
    }
}
