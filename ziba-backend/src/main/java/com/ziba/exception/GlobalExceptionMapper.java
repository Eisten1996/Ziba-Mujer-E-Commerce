package com.ziba.exception;

import com.ziba.dto.ErrorResponse;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.core.Response;
import org.jboss.resteasy.reactive.server.ServerExceptionMapper;

import java.time.Instant;
import java.util.stream.Collectors;

/** Convierte las excepciones en respuestas JSON homogéneas. */
public class GlobalExceptionMapper {

    @ServerExceptionMapper
    public Response handleConstraintViolation(ConstraintViolationException ex) {
        String message = ex.getConstraintViolations().stream()
                .map(GlobalExceptionMapper::formatViolation)
                .sorted()
                .collect(Collectors.joining("; "));
        return build(422, "VALIDATION_ERROR", message);
    }

    @ServerExceptionMapper
    public Response handleBusinessValidation(BusinessValidationException ex) {
        return build(422, "VALIDATION_ERROR", ex.getMessage());
    }

    @ServerExceptionMapper
    public Response handleConflict(ConflictException ex) {
        return build(409, ex.code(), ex.getMessage());
    }

    @ServerExceptionMapper
    public Response handleBadRequest(BadRequestException ex) {
        String message = ex.getMessage() != null && !ex.getMessage().isBlank() ? ex.getMessage() : "La petición no es válida.";
        return build(400, "BAD_REQUEST", message);
    }

    @ServerExceptionMapper
    public Response handleNotFound(NotFoundException ex) {
        String message = ex.getMessage() != null && !ex.getMessage().isBlank()
                ? ex.getMessage() : "El recurso solicitado no fue encontrado.";
        return build(404, "NOT_FOUND", message);
    }

    private static String formatViolation(ConstraintViolation<?> v) {
        String path = v.getPropertyPath().toString();
        // "createOrder.request.items[0].quantity" -> "items[0].quantity"
        String[] parts = path.split("\\.");
        String field = parts.length > 2 ? String.join(".", java.util.Arrays.copyOfRange(parts, 2, parts.length)) : path;
        return field + ": " + v.getMessage();
    }

    private static Response build(int status, String error, String message) {
        return Response.status(status)
                .entity(new ErrorResponse(status, error, message, Instant.now().toString()))
                .build();
    }
}
