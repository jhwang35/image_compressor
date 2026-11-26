package com.jhwang.image_compressor.service;

import com.jhwang.image_compressor.DTO.AuthResponseDTO;
import com.jhwang.image_compressor.DTO.LoginRequest;
import com.jhwang.image_compressor.DTO.RegisterRequest;
import com.jhwang.image_compressor.entity.User;
import com.jhwang.image_compressor.repository.UserRepository;
import com.jhwang.image_compressor.security.JwtService;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponseDTO register(RegisterRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Registration details are required");
        }

        String email = normalizeEmail(request.getEmail());
        String password = request.getPassword();
        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("Password is required");
        }
        if (userRepository.findByEmail(email).isPresent()) {
            throw new EmailAlreadyRegisteredException();
        }

        User user = userRepository.save(new User(email, passwordEncoder.encode(password)));
        return jwtService.issueToken(user.getEmail());
    }

    @Transactional(readOnly = true)
    public AuthResponseDTO login(LoginRequest request) {
        if (request == null) {
            throw new BadCredentialsException("Invalid email or password");
        }

        String email;
        try {
            email = normalizeEmail(request.getUsername());
        } catch (IllegalArgumentException exception) {
            throw new BadCredentialsException("Invalid email or password");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

        String password = request.getPassword();
        if (!user.isEnabled() || password == null || password.isBlank()
                || !passwordEncoder.matches(password, user.getPassword())) {
            throw new BadCredentialsException("Invalid email or password");
        }

        return jwtService.issueToken(user.getEmail());
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
