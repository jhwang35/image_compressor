package com.jhwang.imagecompressor.controller;

import com.jhwang.imagecompressor.dto.ProcessedImageResponse;
import com.jhwang.imagecompressor.dto.ImageDownload;
import com.jhwang.imagecompressor.dto.SavedImageResponse;
import com.jhwang.imagecompressor.service.ImageProcessingService;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.oauth2.jwt.Jwt;

import java.io.IOException;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ImageControllerTests {

    @Test
    void returnsSavedImagesForAuthenticatedUser() {
        ImageProcessingService service = mock(ImageProcessingService.class);
        SavedImageResponse saved = new SavedImageResponse(
                UUID.randomUUID(), "photo.jpg", 50, 75, Instant.now(), "/api/images/test/content"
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
    void streamsSavedImageContentForAuthenticatedUser() throws IOException {
        byte[] imageBytes = {1, 2, 3};
        ImageProcessingService service = mock(ImageProcessingService.class);
        UUID imageId = UUID.randomUUID();
        when(service.openSavedImage(imageId, "person@example.com"))
                .thenReturn(new ImageDownload("photo.jpg", "image/jpeg",
                        new ByteArrayInputStream(imageBytes)));
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "none")
                .subject("person@example.com")
                .build();

        ResponseEntity<org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody> response =
                new ImageController(service).getSavedImageContent(imageId, jwt);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        response.getBody().writeTo(output);

        assertEquals(MediaType.IMAGE_JPEG, response.getHeaders().getContentType());
        assertArrayEquals(imageBytes, output.toByteArray());
    }

    @Test
    void deletesSavedImageForAuthenticatedUser() {
        ImageProcessingService service = mock(ImageProcessingService.class);
        UUID imageId = UUID.randomUUID();
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "none")
                .subject("person@example.com")
                .build();

        ResponseEntity<Void> response = new ImageController(service).deleteSavedImage(imageId, jwt);

        assertEquals(204, response.getStatusCode().value());
        verify(service).deleteSavedImage(imageId, "person@example.com");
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
        when(service.process(file, 75)).thenReturn(new ProcessedImageResponse(
                "photo.jpg",
                "image/jpeg",
                compressed,
                original.length,
                compressed.length,
                percentSaved,
                75,
                false
        ));

        ResponseEntity<byte[]> response = new ImageController(service).processImage(file, 75);

        assertArrayEquals(compressed, response.getBody());
        assertEquals(MediaType.IMAGE_JPEG, response.getHeaders().getContentType());
        assertEquals("attachment; filename=\"photo.jpg\"", response.getHeaders().getFirst("Content-Disposition"));
        assertEquals(
                "X-Original-Retained, X-Original-Size, X-Compressed-Size, X-Percent-Saved",
                response.getHeaders().getFirst("Access-Control-Expose-Headers")
        );
        assertEquals("false", response.getHeaders().getFirst("X-Original-Retained"));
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
        when(service.process(file, 50)).thenReturn(new ProcessedImageResponse(
                "photo.png",
                "image/png",
                compressed,
                original.length,
                compressed.length,
                percentSaved,
                50,
                false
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
                UUID.randomUUID(), "photo.jpg", 3, 75, Instant.now(), "/api/images/test/content"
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
