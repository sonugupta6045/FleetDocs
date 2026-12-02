package com.fleetdocs.document;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fleetdocs.common.api.BusinessException;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;

class FileMagicByteValidatorTest {

    @Test
    void acceptsValidPdfJpegAndPngMagicBytes() {
        byte[] pdf = "%PDF-1.7\n...".getBytes(StandardCharsets.US_ASCII);
        byte[] jpg = new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0};
        byte[] png = new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

        assertThat(FileMagicByteValidator.detectAndValidate(pdf, pdf.length)).isEqualTo("application/pdf");
        assertThat(FileMagicByteValidator.detectAndValidate(jpg, jpg.length)).isEqualTo("image/jpeg");
        assertThat(FileMagicByteValidator.detectAndValidate(png, png.length)).isEqualTo("image/png");
    }

    @Test
    void rejectsRenamedExeOrInvalidContentEvenWithPdfExtension() {
        // PE/MZ executable header ("MZ...")
        byte[] exeBytes = new byte[] {0x4D, 0x5A, (byte) 0x90, 0x00, 0x03, 0x00};

        assertThatThrownBy(() -> FileMagicByteValidator.detectAndValidate(exeBytes, exeBytes.length))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> assertThat(((BusinessException) ex).getCode()).isEqualTo("FILE_TYPE_NOT_ALLOWED"));
    }

    @Test
    void rejectsFilesLargerThan10Mb() {
        byte[] pdfHeader = "%PDF-1.7".getBytes(StandardCharsets.US_ASCII);
        long twelveMb = 12L * 1024 * 1024;

        assertThatThrownBy(() -> FileMagicByteValidator.detectAndValidate(pdfHeader, twelveMb))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> assertThat(((BusinessException) ex).getCode()).isEqualTo("FILE_TOO_LARGE"));
    }
}
