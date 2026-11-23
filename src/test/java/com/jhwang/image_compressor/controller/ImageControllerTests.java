package com.jhwang.image_compressor.controller;

import com.jhwang.image_compressor.service.ImageProcessingService;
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
    void returnsOriginalImageWhenCompressionIsLarger() throws IOException {
        byte[] original = "original-image".getBytes();
        byte[] compressed = "much-larger-compressed-image".getBytes();
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "photo.jpg",
                "image/jpeg",
                original
        );

        ImageProcessingService service = mock(ImageProcessingService.class);
        when(service.process(file, 75)).thenReturn(compressed);

        ResponseEntity<byte[]> response = new ImageController(service).processImage(file, 75);

        assertArrayEquals(original, response.getBody());
        assertEquals(MediaType.IMAGE_JPEG, response.getHeaders().getContentType());
        assertEquals("attachment; filename=\"photo.jpg\"", response.getHeaders().getFirst("Content-Disposition"));
    }

    @Test
    void downloadsCompressedImageWhenItIsSmaller() throws IOException {
        byte[] original = "a-much-larger-original-image".getBytes();
        byte[] compressed = "small".getBytes();
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "photo.png",
                "image/png",
                original
        );

        ImageProcessingService service = mock(ImageProcessingService.class);
        when(service.process(file, 50)).thenReturn(compressed);

        ResponseEntity<byte[]> response = new ImageController(service).processImage(file, 50);

        assertArrayEquals(compressed, response.getBody());
        assertEquals(MediaType.IMAGE_JPEG, response.getHeaders().getContentType());
        assertEquals("attachment; filename=\"photo-compressed.jpg\"", response.getHeaders().getFirst("Content-Disposition"));
    }
}
