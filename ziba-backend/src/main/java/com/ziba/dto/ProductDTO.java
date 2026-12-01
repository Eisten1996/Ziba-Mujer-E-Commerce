package com.ziba.dto;

import com.ziba.model.Categoria;
import com.ziba.model.Producto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/** Producto tal como lo ven la tienda y el panel. */
public record ProductDTO(
        UUID id,
        int code,
        String slug,
        String name,
        Categoria category,
        String brand,
        String dimensions,
        String includes,
        String description,
        BigDecimal regularPrice,
        BigDecimal price,
        String promoText,
        boolean isNew,
        boolean active,
        boolean livePinned,
        int totalStock,
        List<ColorDTO> colors,
        List<String> images) {

    public record ColorDTO(UUID id, String name, String hex, int stock) {
    }

    public static ProductDTO from(Producto p) {
        return new ProductDTO(
                p.id, p.code, p.slug, p.name, p.category, p.brand, p.dimensions, p.includes,
                p.description, p.regularPrice, p.price, p.promoText, p.isNew, p.active, p.livePinned,
                p.totalStock(),
                p.colors.stream().map(c -> new ColorDTO(c.id, c.name, c.hex, c.stock)).toList(),
                p.images.stream().map(i -> i.url).toList());
    }
}
