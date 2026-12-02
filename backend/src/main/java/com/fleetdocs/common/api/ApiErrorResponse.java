package com.fleetdocs.common.api;

import java.util.List;

public record ApiErrorResponse(String code, String message, List<FieldErrorItem> fieldErrors) {

    public static ApiErrorResponse of(String code, String message) {
        return new ApiErrorResponse(code, message, List.of());
    }

    public static ApiErrorResponse of(String code, String message, List<FieldErrorItem> fieldErrors) {
        return new ApiErrorResponse(code, message, fieldErrors == null ? List.of() : fieldErrors);
    }
}
