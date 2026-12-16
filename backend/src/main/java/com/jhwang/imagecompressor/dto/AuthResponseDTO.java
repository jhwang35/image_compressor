package com.jhwang.imagecompressor.dto;

import java.time.Instant;

public record AuthResponseDTO(String token, String tokenType, Instant expiresAt) {
}