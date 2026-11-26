package com.jhwang.image_compressor.controller;

import com.jhwang.image_compressor.DTO.AuthResponseDTO;
import com.jhwang.image_compressor.DTO.LoginRequest;
import com.jhwang.image_compressor.DTO.RegisterRequest;
import com.jhwang.image_compressor.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public AuthResponseDTO register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponseDTO login(@RequestBody LoginRequest request) {
        return authService.login(request);
    }
}