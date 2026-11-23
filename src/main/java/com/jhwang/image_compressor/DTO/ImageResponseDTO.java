package com.jhwang.image_compressor.DTO;


public record ImageResponseDTO(
        String fileName,
        String contentType,
        byte[] imageData,
        long originalSize,
        long compressedSize,
        double percentSaved,
        int quality
) {}
