package com.ziba.dto;

import java.util.List;

/** Página de resultados. */
public record PageDTO<T>(List<T> content, int page, int size, long totalElements, int totalPages) {
}
