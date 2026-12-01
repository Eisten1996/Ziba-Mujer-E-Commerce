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

import java.util.UUID;

/** Color disponible de un producto, con su propio stock. */
@Entity
@Table(name = "producto_color")
public class ProductoColor extends PanacheEntityBase {

    @Id
    public UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "producto_id", nullable = false)
    public Producto producto;

    @Column(nullable = false, length = 40)
    public String name;

    @Column(length = 7)
    public String hex;

    @Column(nullable = false)
    public int stock;

    @Column(name = "sort_order", nullable = false)
    public int sortOrder;

    @PrePersist
    void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
    }
}
