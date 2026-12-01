package com.ziba.dto;

import com.ziba.model.LiveEstado;
import com.ziba.model.Producto;

import java.time.LocalDateTime;
import java.util.List;

/** Estado público del live y los productos que se están mostrando. */
public record LiveDTO(
        boolean active,
        String title,
        String tiktokUser,
        String tiktokUrl,
        LocalDateTime startedAt,
        List<ProductDTO> products) {

    public static LiveDTO from(LiveEstado live, List<Producto> pinned) {
        return new LiveDTO(
                live.active, live.title, live.tiktokUser,
                "https://www.tiktok.com/@" + live.tiktokUser + "/live",
                live.startedAt,
                pinned.stream().map(ProductDTO::from).toList());
    }
}
