package com.jhwang.imagecompressor.service;

import com.jhwang.imagecompressor.dto.ImageResponse;
import com.jhwang.imagecompressor.dto.SavedImageResponse;
import com.jhwang.imagecompressor.entity.Image;
import com.jhwang.imagecompressor.entity.User;
import com.jhwang.imagecompressor.repository.ImageRepository;
import com.jhwang.imagecompressor.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.UUID;

import java.util.Optional;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class ImageProcessingServiceTests {

    @Test
    void returnsSavedImageMetadataForTheRequestedUser() {
        ImageRepository imageRepository = mock(ImageRepository.class);
        User owner = new User("person@example.com", "encoded-password");
        Image image = new Image("photo.jpg", "image/jpeg", 500, 300, 60,
                "compressed/photo.jpg", owner);
        UUID id = UUID.randomUUID();
        Instant createdAt = Instant.parse("2026-01-02T03:04:05Z");
        image.setId(id);
        image.setCreatedAt(createdAt);
        when(imageRepository.findAllByUser_EmailOrderByCreationDateDesc(owner.getEmail()))
                .thenReturn(List.of(image));

        List<SavedImageResponse> result = service(
                imageRepository, mock(S3StorageService.class)
        ).findSavedImages(owner.getEmail());

        assertEquals(List.of(new SavedImageResponse(
                id, "photo.jpg", "image/jpeg", 500, 300, 60, createdAt
        )), result);
        verify(imageRepository).findAllByUser_EmailOrderByCreationDateDesc(owner.getEmail());
    }

    @Test
    void rejectsEmptyFile() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "empty.jpg",
                "image/jpeg",
                new byte[0]
        );

        assertThrows(IllegalArgumentException.class,
                () -> service(mock(ImageRepository.class), mock(S3StorageService.class)).process(file, 75));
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
                () -> service(mock(ImageRepository.class), mock(S3StorageService.class)).process(file, 75));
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

        ImageRepository imageRepository = mock(ImageRepository.class);
        ImageResponse result = service(imageRepository, mock(S3StorageService.class)).process(file, 20);

        assertNotNull(result);
        assertEquals("test.png", result.fileName());
        assertEquals("image/jpeg", result.contentType());
        assertEquals(source.size(), result.originalSize());
        assertEquals(result.imageData().length, result.compressedSize());
        assertEquals(
                ((double) (result.originalSize() - result.compressedSize())
                        / result.originalSize()) * 100,
                result.percentSaved(),
                0.0001
        );
        assertEquals(20, result.quality());
        assertTrue(result.imageData().length > 0);
        assertNotNull(ImageIO.read(new java.io.ByteArrayInputStream(result.imageData())));
        verifyNoInteractions(imageRepository);
    }

    @Test
    void defaultsOutOfRangeQualityTo75() throws IOException {
        BufferedImage image = new BufferedImage(10, 10, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream source = new ByteArrayOutputStream();
        ImageIO.write(image, "png", source);
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "test.png",
                "image/png",
                source.toByteArray()
        );

        ImageResponse result = service(mock(ImageRepository.class), mock(S3StorageService.class)).process(file, 101);

        assertEquals(75, result.quality());
    }

    @Test
    void savesCompressedJpegToS3AndPersistsItsMetadata() throws IOException {
        byte[] jpeg = createJpeg();
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", jpeg);
        ImageRepository imageRepository = mock(ImageRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        S3StorageService s3StorageService = mock(S3StorageService.class);
        User owner = new User("person@example.com", "encoded-password");
        UUID id = UUID.randomUUID();
        when(userRepository.findByEmail(owner.getEmail())).thenReturn(Optional.of(owner));
        when(imageRepository.save(any(Image.class))).thenAnswer(invocation -> {
            Image image = invocation.getArgument(0);
            image.setId(id);
            return image;
        });

        SavedImageResponse result = service(imageRepository, userRepository, s3StorageService)
                .save(file, 500, 60, owner.getEmail());

        assertEquals(id, result.id());
        assertEquals("photo.jpg", result.fileName());
        assertEquals("image/jpeg", result.contentType());
        assertEquals(500, result.originalSize());
        assertEquals(jpeg.length, result.compressedSize());
        assertEquals(60, result.quality());
        verify(s3StorageService).uploadImage(eq(jpeg), argThat(key -> key.startsWith("compressed/")), eq("image/jpeg"));
        verify(imageRepository).save(argThat(image -> image.getUser() == owner));
    }

    private ImageProcessingService service(ImageRepository imageRepository, S3StorageService s3StorageService) {
        return service(imageRepository, mock(UserRepository.class), s3StorageService);
    }

    private ImageProcessingService service(
            ImageRepository imageRepository,
            UserRepository userRepository,
            S3StorageService s3StorageService
    ) {
        return new ImageProcessingService(imageRepository, userRepository, s3StorageService);
    }

    private byte[] createJpeg() throws IOException {
        BufferedImage image = new BufferedImage(10, 10, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, "jpg", output);
        return output.toByteArray();
    }
}
