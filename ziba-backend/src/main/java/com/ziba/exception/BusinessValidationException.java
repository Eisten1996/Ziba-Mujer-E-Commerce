package com.ziba.exception;

/** 422: datos válidos en forma pero que no cumplen una regla del negocio. */
public class BusinessValidationException extends RuntimeException {

    public BusinessValidationException(String message) {
        super(message);
    }
}
