package com.ziba.dto;

import com.ziba.model.Categoria;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/** Datos para crear o editar un producto desde el panel. */
public record ProductRequest(
        @NotBlank(message = "es obligatorio") @Size(max = 120, message = "máximo 120 caracteres") String name,
        @NotNull(message = "es obligatoria") Categoria category,
        @Size(max = 60, message = "máximo 60 caracteres") String brand,
        @Size(max = 60, message = "máximo 60 caracteres") String dimensions,
        @Size(max = 150, message = "máximo 150 caracteres") String includes,
        @Size(max = 600, message = "máximo 600 caracteres") String description,
        @DecimalMin(value = "0.01", message = "debe ser mayor que 0") @DecimalMax(value = "99999.99") BigDecimal regularPrice,
        @NotNull(message = "es obligatorio") @DecimalMin(value = "0.01", message = "debe ser mayor que 0")
        @DecimalMax(value = "99999.99") BigDecimal price,
        @Size(max = 60, message = "máximo 60 caracteres") String promoText,
        boolean isNew,
        @NotEmpty(message = "agrega al menos un color") @Size(max = 20, message = "máximo 20 colores")
        List<@Valid ColorRequest> colors,
        @Size(max = 10, message = "máximo 10 fotos")
        List<@NotBlank @Size(max = 500) String> images) {

    /** Un color del producto; {@code id} viene vacío en los colores nuevos. */
    public record ColorRequest(
            UUID id,
            @NotBlank(message = "es obligatorio") @Size(max = 40, message = "máximo 40 caracteres") String name,
            @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "debe ser un color #RRGGBB") String hex,
            @Min(value = 0, message = "no puede ser negativo") @Max(value = 9999) int stock) {
    }
}
