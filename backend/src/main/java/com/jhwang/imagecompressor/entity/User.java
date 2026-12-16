package com.jhwang.imagecompressor.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name="users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private boolean enabled = true;

    private Instant creationDate;
    private Instant lastUpdate;

    protected User() {
    }

    public User(String email, String password) {
        this.email = email;
        this.password = password;
    }

    @PrePersist
    private void onCreate() {
        Instant now = Instant.now();
        creationDate = now;
        lastUpdate = now;
    }

    @PreUpdate
    private void onUpdate() {
        lastUpdate = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPassword() {
        return password;
    }

    public boolean isEnabled() {
        return enabled;
    }
}
