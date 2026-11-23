package com.jhwang.image_compressor.service;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ImageProcessingServiceTests {

    @Test
    void rejectsEmptyFile() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "empty.jpg",
                "image/jpeg",
                new byte[0]
        );

        assertThrows(IllegalArgumentException.class,
                () -> new ImageProcessingService().process(file, 75));
    }

    @Test
    void rejectsUnsupportedImageContent() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "not-an-image.txt",
                "text/plain",
                "not an image".getBytes()
        );

        assertThrows(IllegalArgumentException.class,
                () -> new ImageProcessingService().process(file, 75));
    }

    @Test
    void producesJPEGOutput() throws IOException {
        BufferedImage image = new BufferedImage(800, 600, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < image.getHeight(); y++) {
            for (int x = 0; x < image.getWidth(); x++) {
                image.setRGB(x, y, new Color(x % 256, y % 256, (x + y) % 256).getRGB());
            }
        }

        ByteArrayOutputStream source = new ByteArrayOutputStream();
        ImageIO.write(image, "png", source);

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "test.png",
                "image/png",
                source.toByteArray()
        );

        byte[] result = new ImageProcessingService().process(file, 20);

        assertNotNull(result);
        assertTrue(result.length > 0);
        assertNotNull(ImageIO.read(new java.io.ByteArrayInputStream(result)));
    }
}
