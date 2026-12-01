package com.ziba.dto;

/** Respuesta de error homogénea para todos los endpoints. */
public record ErrorResponse(int status, String error, String message, String timestamp) {
}
