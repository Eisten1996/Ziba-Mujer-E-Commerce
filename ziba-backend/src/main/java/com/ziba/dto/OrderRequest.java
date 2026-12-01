package com.ziba.dto;

import com.ziba.model.DeliveryMethod;
import com.ziba.model.SalesChannel;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

/**
 * Pedido nuevo. La tienda web siempre crea pedidos {@code WEB}; el panel puede indicar
 * {@code TIKTOK_LIVE} o {@code WHATSAPP} en {@link #channel()}.
 */
public record OrderRequest(
        @NotBlank(message = "es obligatorio") @Size(max = 100, message = "máximo 100 caracteres") String customerName,
        @NotBlank(message = "es obligatorio")
        @Pattern(regexp = "^9\\d{8}$", message = "debe ser un celular peruano de 9 dígitos que empiece con 9")
        String customerPhone,
        @Size(max = 40, message = "máximo 40 caracteres") String tiktokUser,
        @NotNull(message = "es obligatoria") DeliveryMethod deliveryMethod,
        @Size(max = 200, message = "máximo 200 caracteres") String deliveryAddress,
        @Size(max = 80, message = "máximo 80 caracteres") String district,
        @Size(max = 300, message = "máximo 300 caracteres") String notes,
        SalesChannel channel,
        @NotEmpty(message = "el pedido no tiene productos") @Size(max = 30)
        List<@Valid Item> items) {

    public record Item(
            @NotNull UUID productId,
            @NotNull UUID colorId,
            @Min(value = 1, message = "mínimo 1") @Max(value = 20, message = "máximo 20") int quantity) {
    }
}
