package com.jhwang.imagecompressor.repository;

import com.jhwang.imagecompressor.entity.Image;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;
import java.util.List;
import java.util.Optional;

public interface ImageRepository extends JpaRepository<Image, UUID> {
    List<Image> findAllByUser_EmailOrderByCreationDateDesc(String email);

    Optional<Image> findByIdAndUser_Email(UUID id, String email);
}
