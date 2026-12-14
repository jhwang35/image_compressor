package com.jhwang.imagecompressor.controller;

import com.jhwang.imagecompressor.dto.ImageResponse;
import com.jhwang.imagecompressor.dto.SavedImageResponse;
import com.jhwang.imagecompressor.service.ImageProcessingService;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.oauth2.jwt.Jwt;

import java.io.IOException;
import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ImageControllerTests {

    @Test
    void returnsSavedImagesForAuthenticatedUser() {
        ImageProcessingService service = mock(ImageProcessingService.class);
        SavedImageResponse saved = new SavedImageResponse(
                UUID.randomUUID(), "photo.jpg", "image/jpeg", 100, 50, 75, Instant.now()
        );
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "none")
                .subject("person@example.com")
                .build();
        when(service.findSavedImages("person@example.com")).thenReturn(java.util.List.of(saved));

        ResponseEntity<java.util.List<SavedImageResponse>> response =
                new ImageController(service).getSavedImages(jwt);

        assertEquals(200, response.getStatusCode().value());
        assertEquals(java.util.List.of(saved), response.getBody());
    }

    @Test
    void returnsProcessedImageAndMetadataWhenCompressionIsLarger() throws IOException {
        byte[] original = "original-image".getBytes();
        byte[] compressed = "much-larger-compressed-image".getBytes();
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "photo.jpg",
                "image/jpeg",
                original
        );

        ImageProcessingService service = mock(ImageProcessingService.class);
        double percentSaved =
                ((double) (original.length - compressed.length) / original.length) * 100;
        when(service.process(file, 75)).thenReturn(new ImageResponse(
                "photo.jpg",
                "image/jpeg",
                compressed,
                original.length,
                compressed.length,
                percentSaved,
                75
        ));

        ResponseEntity<byte[]> response = new ImageController(service).processImage(file, 75);

        assertArrayEquals(compressed, response.getBody());
        assertEquals(MediaType.IMAGE_JPEG, response.getHeaders().getContentType());
        assertEquals("attachment; filename=\"photo.jpg\"", response.getHeaders().getFirst("Content-Disposition"));
        assertEquals(
                "X-Original-Size, X-Compressed-Size, X-Percent-Saved",
                response.getHeaders().getFirst("Access-Control-Expose-Headers")
        );
        assertEquals(Long.toString(original.length), response.getHeaders().getFirst("X-Original-Size"));
        assertEquals(Long.toString(compressed.length), response.getHeaders().getFirst("X-Compressed-Size"));
        assertEquals(Double.toString(percentSaved), response.getHeaders().getFirst("X-Percent-Saved"));
    }

    @Test
    void returnsProcessedImageAndItsContentTypeWhenCompressionIsSmaller() throws IOException {
        byte[] original = "a-much-larger-original-image".getBytes();
        byte[] compressed = "small".getBytes();
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "photo.png",
                "image/png",
                original
        );

        ImageProcessingService service = mock(ImageProcessingService.class);
        double percentSaved =
                ((double) (original.length - compressed.length) / original.length) * 100;
        when(service.process(file, 50)).thenReturn(new ImageResponse(
                "photo.png",
                "image/png",
                compressed,
                original.length,
                compressed.length,
                percentSaved,
                50
        ));

        ResponseEntity<byte[]> response = new ImageController(service).processImage(file, 50);

        assertArrayEquals(compressed, response.getBody());
        assertEquals(MediaType.IMAGE_PNG, response.getHeaders().getContentType());
        assertEquals("attachment; filename=\"photo.png\"", response.getHeaders().getFirst("Content-Disposition"));
    }

    @Test
    void savesImageAndReturnsCreatedResponse() throws IOException {
        MockMultipartFile file = new MockMultipartFile(
                "file", "photo.jpg", "image/jpeg", new byte[]{1, 2, 3}
        );
        ImageProcessingService service = mock(ImageProcessingService.class);
        SavedImageResponse saved = new SavedImageResponse(
                UUID.randomUUID(), "photo.jpg", "image/jpeg", 100, 3, 75, Instant.now()
        );
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "none")
                .subject("person@example.com")
                .build();
        when(service.save(file, 100, 75, "person@example.com")).thenReturn(saved);

        ResponseEntity<SavedImageResponse> response =
                new ImageController(service).saveImage(file, 100, 75, jwt);

        assertEquals(201, response.getStatusCode().value());
        assertEquals(saved, response.getBody());
    }
}
