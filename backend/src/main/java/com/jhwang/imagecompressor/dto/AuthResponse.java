package com.jhwang.imagecompressor.dto;

import java.time.Instant;

public record AuthResponse(String token, String tokenType, Instant expiresAt) {
}