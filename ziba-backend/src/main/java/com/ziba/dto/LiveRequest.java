package com.ziba.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Encender o apagar el live y ajustar su título y la cuenta de TikTok. */
public record LiveRequest(
        boolean active,
        @Size(max = 120, message = "máximo 120 caracteres") String title,
        @NotBlank(message = "es obligatorio")
        @Pattern(regexp = "^[A-Za-z0-9_.]{2,24}$", message = "usuario de TikTok sin @ (letras, números, _ y .)")
        String tiktokUser) {
}
