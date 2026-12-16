package com.jhwang.imagecompressor.controller;

import com.jhwang.imagecompressor.dto.ImageResponseDTO;
import com.jhwang.imagecompressor.service.ImageProcessingService;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ImageControllerTests {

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
        when(service.process(file, 75)).thenReturn(new ImageResponseDTO(
                "photo.jpg", "image/jpeg", compressed, original.length, compressed.length, 0, 75
        ));

        ResponseEntity<byte[]> response = new ImageController(service).processImage(file, 75);

        assertArrayEquals(compressed, response.getBody());
        assertEquals(MediaType.IMAGE_JPEG, response.getHeaders().getContentType());
        assertEquals("attachment; filename=\"photo.jpg\"", response.getHeaders().getFirst("Content-Disposition"));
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
        when(service.process(file, 50)).thenReturn(new ImageResponseDTO(
                "photo.png", "image/png", compressed, original.length, compressed.length, 0, 50
        ));

        ResponseEntity<byte[]> response = new ImageController(service).processImage(file, 50);

        assertArrayEquals(compressed, response.getBody());
        assertEquals(MediaType.IMAGE_PNG, response.getHeaders().getContentType());
        assertEquals("attachment; filename=\"photo.png\"", response.getHeaders().getFirst("Content-Disposition"));
    }
}
