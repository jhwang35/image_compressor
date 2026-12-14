package com.jhwang.imagecompressor.dto;

import java.time.Instant;
import java.util.UUID;

public record SavedImageResponse(
        UUID id,
        String fileName,
        String contentType,
        long originalSize,
        long compressedSize,
        int quality,
        Instant createdAt
) { }
