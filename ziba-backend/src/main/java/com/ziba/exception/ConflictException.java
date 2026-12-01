package com.ziba.exception;

/** 409: la operación choca con el estado actual (stock insuficiente, cambio de estado no permitido...). */
public class ConflictException extends RuntimeException {

    private final String code;

    public ConflictException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String code() {
        return code;
    }
}
