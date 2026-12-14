package com.jhwang.imagecompressor.dto;


public record ImageResponse(
        String fileName,
        String contentType,
        byte[] imageData,
        long originalSize,
        long compressedSize,
        double percentSaved,
        int quality
) {}
