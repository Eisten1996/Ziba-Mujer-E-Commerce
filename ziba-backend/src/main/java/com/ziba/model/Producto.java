package com.ziba.model;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Cartera, mochila, accesorio o joya del catálogo. */
@Entity
@Table(name = "producto")
public class Producto extends PanacheEntityBase {

    @Id
    public UUID id;

    /** Número correlativo que se menciona en el live ("el 12"); no cambia nunca. */
    @Column(nullable = false, unique = true)
    public int code;

    @Column(nullable = false, unique = true, length = 140)
    public String slug;

    @Column(nullable = false, length = 120)
    public String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    public Categoria category;

    @Column(length = 60)
    public String brand;

    @Column(length = 60)
    public String dimensions;

    @Column(length = 150)
    public String includes;

    @Column(length = 600)
    public String description;

    /** Precio normal (tachado); nulo si no hay oferta. */
    @Column(name = "regular_price", precision = 8, scale = 2)
    public BigDecimal regularPrice;

    /** Precio de venta. */
    @Column(nullable = false, precision = 8, scale = 2)
    public BigDecimal price;

    @Column(name = "promo_text", length = 60)
    public String promoText;

    @Column(name = "is_new", nullable = false)
    public boolean isNew;

    @Column(nullable = false)
    public boolean active;

    /** Se está mostrando ahora en el live de TikTok. */
    @Column(name = "live_pinned", nullable = false)
    public boolean livePinned;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt;

    @OneToMany(mappedBy = "producto", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("sortOrder ASC")
    public List<ProductoColor> colors = new ArrayList<>();

    @OneToMany(mappedBy = "producto", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("sortOrder ASC")
    public List<ProductoImagen> images = new ArrayList<>();

    @PrePersist
    void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public int totalStock() {
        return colors.stream().mapToInt(c -> c.stock).sum();
    }

    public String coverUrl() {
        return images.isEmpty() ? null : images.get(0).url;
    }

    public static List<Producto> listActive() {
        return list("active = true order by isNew desc, code asc");
    }

    public static List<Producto> listAllForAdmin() {
        return list("order by code asc");
    }

    public static List<Producto> listLive() {
        return list("active = true and livePinned = true order by code asc");
    }

    public static Optional<Producto> findBySlug(String slug) {
        return find("slug", slug).firstResultOptional();
    }

    public static boolean slugTaken(String slug, UUID exceptId) {
        return exceptId == null
                ? count("slug", slug) > 0
                : count("slug = ?1 and id <> ?2", slug, exceptId) > 0;
    }

    public static int nextCode() {
        Integer max = getEntityManager()
                .createQuery("select max(p.code) from Producto p", Integer.class)
                .getSingleResult();
        return max == null ? 1 : max + 1;
    }
}
