package com.jhwang.image_compressor.DTO;

import java.time.Instant;

public record AuthResponseDTO(String token, String tokenType, Instant expiresAt) {
}