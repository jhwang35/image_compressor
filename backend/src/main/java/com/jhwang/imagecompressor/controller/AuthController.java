package com.jhwang.imagecompressor.controller;

import com.jhwang.imagecompressor.dto.AuthResponseDTO;
import com.jhwang.imagecompressor.dto.LoginRequest;
import com.jhwang.imagecompressor.dto.RegisterRequest;
import com.jhwang.imagecompressor.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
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