package com.fleetdocs.document;

import com.fleetdocs.common.api.BusinessException;
import com.fleetdocs.common.api.FieldErrorItem;
import java.util.List;
import org.springframework.http.HttpStatus;

public final class FileMagicByteValidator {

    public static final long MAX_FILE_SIZE_BYTES = 10L * 1024 * 1024;

    private FileMagicByteValidator() {}

    public static String detectAndValidate(byte[] bytes, long reportedSize) {
        long size = bytes != null ? Math.max(bytes.length, reportedSize) : reportedSize;
        if (size > MAX_FILE_SIZE_BYTES) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "FILE_TOO_LARGE",
                    "File exceeds maximum allowed size of 10 MB",
                    List.of(new FieldErrorItem("file", "File exceeds maximum allowed size of 10 MB")));
        }
        if (bytes == null || bytes.length < 4) {
            throw notAllowed();
        }

        // PDF: %PDF (0x25 0x50 0x44 0x46)
        if (bytes[0] == 0x25 && bytes[1] == 0x50 && bytes[2] == 0x44 && bytes[3] == 0x46) {
            return "application/pdf";
        }

        // JPEG: FF D8 FF
        if ((bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }

        // PNG: 89 50 4E 47
        if ((bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47) {
            return "image/png";
        }

        throw notAllowed();
    }

    private static BusinessException notAllowed() {
        return new BusinessException(
                HttpStatus.BAD_REQUEST,
                "FILE_TYPE_NOT_ALLOWED",
                "Only PDF, JPG, and PNG files are allowed",
                List.of(new FieldErrorItem("file", "Only PDF, JPG, and PNG files are allowed")));
    }
}
