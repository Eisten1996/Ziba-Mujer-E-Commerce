package com.ziba.service;

import com.ziba.dto.ProductRequest;
import com.ziba.exception.BusinessValidationException;
import com.ziba.model.Producto;
import com.ziba.model.ProductoColor;
import com.ziba.model.ProductoImagen;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;

import java.text.Normalizer;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** Alta, edición y publicación de productos. */
@ApplicationScoped
public class CatalogService {

    public Producto get(UUID id) {
        Producto p = Producto.findById(id);
        if (p == null) {
            throw new NotFoundException("El producto no existe.");
        }
        return p;
    }

    @Transactional
    public Producto create(ProductRequest req) {
        Producto p = new Producto();
        p.code = Producto.nextCode();
        p.active = true;
        apply(p, req);
        p.slug = uniqueSlug(req.name(), null);
        p.persist();
        return p;
    }

    @Transactional
    public Producto update(UUID id, ProductRequest req) {
        Producto p = get(id);
        apply(p, req);
        return p;
    }

    @Transactional
    public Producto setActive(UUID id, boolean active) {
        Producto p = get(id);
        p.active = active;
        if (!active) {
            p.livePinned = false;
        }
        return p;
    }

    @Transactional
    public Producto setLivePinned(UUID id, boolean pinned) {
        Producto p = get(id);
        if (pinned && !p.active) {
            throw new BusinessValidationException("Publica el producto antes de mostrarlo en el live.");
        }
        p.livePinned = pinned;
        return p;
    }

    /** Quita todos los productos del live (al apagarlo). */
    @Transactional
    public void unpinAll() {
        Producto.update("livePinned = false where livePinned = true");
    }

    private void apply(Producto p, ProductRequest req) {
        if (req.regularPrice() != null && req.regularPrice().compareTo(req.price()) <= 0) {
            throw new BusinessValidationException("regularPrice: el precio normal debe ser mayor que el precio de venta.");
        }
        Set<String> names = new HashSet<>();
        for (ProductRequest.ColorRequest c : req.colors()) {
            if (!names.add(c.name().trim().toLowerCase(Locale.ROOT))) {
                throw new BusinessValidationException("colors: el color \"" + c.name().trim() + "\" está repetido.");
            }
        }

        p.name = req.name().trim();
        p.category = req.category();
        p.brand = blankToNull(req.brand());
        p.dimensions = blankToNull(req.dimensions());
        p.includes = blankToNull(req.includes());
        p.description = blankToNull(req.description());
        p.regularPrice = req.regularPrice();
        p.price = req.price();
        p.promoText = blankToNull(req.promoText());
        p.isNew = req.isNew();

        mergeColors(p, req.colors());

        p.images.clear();
        List<String> images = req.images() == null ? List.of() : req.images();
        for (int i = 0; i < images.size(); i++) {
            ProductoImagen img = new ProductoImagen();
            img.producto = p;
            img.url = images.get(i).trim();
            img.sortOrder = i;
            p.images.add(img);
        }
    }

    /** Conserva el id de los colores que ya existían para que las órdenes sigan apuntando a ellos. */
    private void mergeColors(Producto p, List<ProductRequest.ColorRequest> requested) {
        Map<UUID, ProductoColor> existing = new HashMap<>();
        p.colors.forEach(c -> existing.put(c.id, c));
        p.colors.clear();
        for (int i = 0; i < requested.size(); i++) {
            ProductRequest.ColorRequest r = requested.get(i);
            ProductoColor c = r.id() != null && existing.containsKey(r.id()) ? existing.get(r.id()) : new ProductoColor();
            c.producto = p;
            c.name = r.name().trim();
            c.hex = blankToNull(r.hex());
            c.stock = r.stock();
            c.sortOrder = i;
            p.colors.add(c);
        }
    }

    private static String uniqueSlug(String name, UUID exceptId) {
        String base = Normalizer.normalize(name, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        if (base.isEmpty()) {
            base = "producto";
        }
        base = base.length() > 120 ? base.substring(0, 120) : base;
        String slug = base;
        for (int n = 2; Producto.slugTaken(slug, exceptId); n++) {
            slug = base + "-" + n;
        }
        return slug;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
