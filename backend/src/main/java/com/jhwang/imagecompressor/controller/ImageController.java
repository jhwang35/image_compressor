package com.jhwang.imagecompressor.controller;

import com.jhwang.imagecompressor.dto.ImageResponse;
import com.jhwang.imagecompressor.dto.SavedImageResponse;
import com.jhwang.imagecompressor.service.ImageProcessingService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/images")
public class ImageController {
    private final ImageProcessingService imageProcessingService;

    public ImageController(ImageProcessingService imageProcessingService) {
        this.imageProcessingService = imageProcessingService;
    }

    @GetMapping
    public ResponseEntity<List<SavedImageResponse>> getSavedImages(
            @AuthenticationPrincipal Jwt jwt
    ) {
        return ResponseEntity.ok(imageProcessingService.findSavedImages(jwt.getSubject()));
    }

    // returns compressed image in body
    // returns original size, compressed size, and percent saved in headers
    @PostMapping("/process")
    public ResponseEntity<byte[]> processImage(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "quality", defaultValue = "75") int quality
    ) throws IOException {

        ImageResponse result = imageProcessingService.process(file, quality);

        return ResponseEntity.ok()
                .contentType(resolveContentType(result.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + file.getOriginalFilename() + "\"")
                .header("X-Original-Size", Long.toString(result.originalSize()))
                .header("X-Compressed-Size", Long.toString(result.compressedSize()))
                .header("X-Percent-Saved", Double.toString(result.percentSaved()))
                .header(
                        "Access-Control-Expose-Headers",
                        "X-Original-Size, X-Compressed-Size, X-Percent-Saved"
                )
                .body(result.imageData());
    }

    @PostMapping("/save")
    public ResponseEntity<SavedImageResponse> saveImage(
            @RequestParam("file") MultipartFile file,
            @RequestParam("originalSize") long originalSize,
            @RequestParam("quality") int quality,
            @AuthenticationPrincipal Jwt jwt
    ) throws IOException {
        SavedImageResponse result = imageProcessingService.save(
                file,
                originalSize,
                quality,
                jwt.getSubject()
        );
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(result);
    }

    private MediaType resolveContentType(String contentType) {
        if (contentType == null || contentType.isBlank()) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }

        try {
            return MediaType.parseMediaType(contentType);
        } catch (IllegalArgumentException exception) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }
    }
}
