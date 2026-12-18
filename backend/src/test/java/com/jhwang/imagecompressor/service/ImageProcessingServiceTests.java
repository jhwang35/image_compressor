package com.jhwang.imagecompressor.service;

import com.jhwang.imagecompressor.dto.ProcessedImageResponse;
import com.jhwang.imagecompressor.dto.SavedImageResponse;
import com.jhwang.imagecompressor.entity.Image;
import com.jhwang.imagecompressor.entity.User;
import com.jhwang.imagecompressor.repository.ImageRepository;
import com.jhwang.imagecompressor.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.S3Exception;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.UUID;

import java.util.Optional;
import java.time.Instant;
import java.util.List;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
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
import static org.mockito.Mockito.inOrder;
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
                id, "photo.jpg", 300, 60, createdAt,
                "/api/images/" + id + "/content"
        )), result);
        verify(imageRepository).findAllByUser_EmailOrderByCreationDateDesc(owner.getEmail());
    }

    @Test
    void reportsNotFoundWhenSavedImageObjectIsMissingFromS3() {
        ImageRepository imageRepository = mock(ImageRepository.class);
        S3StorageService s3StorageService = mock(S3StorageService.class);
        User owner = new User("person@example.com", "encoded-password");
        UUID id = UUID.randomUUID();
        Image image = new Image("photo.jpg", "image/jpeg", 500, 300, 60,
                "compressed/photo.jpg", owner);
        when(imageRepository.findByIdAndUser_Email(id, owner.getEmail())).thenReturn(Optional.of(image));
        when(s3StorageService.getImage(image.getS3Key())).thenThrow(NoSuchKeyException.builder()
                .message("The specified key does not exist.")
                .build());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service(imageRepository, s3StorageService).openSavedImage(id, owner.getEmail()));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        assertEquals("Saved image content is missing from storage", exception.getReason());
    }

    @Test
    void reportsBadGatewayForS3FailureWhenLoadingSavedImage() {
        ImageRepository imageRepository = mock(ImageRepository.class);
        S3StorageService s3StorageService = mock(S3StorageService.class);
        User owner = new User("person@example.com", "encoded-password");
        UUID id = UUID.randomUUID();
        Image image = new Image("photo.jpg", "image/jpeg", 500, 300, 60,
                "compressed/photo.jpg", owner);
        when(imageRepository.findByIdAndUser_Email(id, owner.getEmail())).thenReturn(Optional.of(image));
        when(s3StorageService.getImage(image.getS3Key())).thenThrow(S3Exception.builder()
                .statusCode(503)
                .message("S3 is unavailable")
                .build());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service(imageRepository, s3StorageService).openSavedImage(id, owner.getEmail()));

        assertEquals(HttpStatus.BAD_GATEWAY, exception.getStatusCode());
        assertEquals("Unable to load saved image content", exception.getReason());
    }

    @Test
    void deletesImageFromS3AndRepositoryForItsOwner() {
        ImageRepository imageRepository = mock(ImageRepository.class);
        S3StorageService s3StorageService = mock(S3StorageService.class);
        User owner = new User("person@example.com", "encoded-password");
        UUID id = UUID.randomUUID();
        Image image = new Image("photo.jpg", "image/jpeg", 500, 300, 60,
                "compressed/photo.jpg", owner);
        when(imageRepository.findByIdAndUser_Email(id, owner.getEmail())).thenReturn(Optional.of(image));

        service(imageRepository, s3StorageService).deleteSavedImage(id, owner.getEmail());

        var deletionOrder = inOrder(s3StorageService, imageRepository);
        deletionOrder.verify(s3StorageService).deleteImage(image.getS3Key());
        deletionOrder.verify(imageRepository).delete(image);
    }

    @Test
    void doesNotDeleteImageWhenItDoesNotBelongToRequestedUser() {
        ImageRepository imageRepository = mock(ImageRepository.class);
        S3StorageService s3StorageService = mock(S3StorageService.class);
        UUID id = UUID.randomUUID();
        when(imageRepository.findByIdAndUser_Email(id, "person@example.com"))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service(imageRepository, s3StorageService)
                        .deleteSavedImage(id, "person@example.com"));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verifyNoInteractions(s3StorageService);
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
    void rejectsImageFormatsOutsideTheSupportedList() throws IOException {
        BufferedImage image = new BufferedImage(10, 10, BufferedImage.TYPE_BYTE_BINARY);
        ByteArrayOutputStream source = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(image, "wbmp", source));
        MockMultipartFile file = new MockMultipartFile(
                "file", "test.wbmp", "image/vnd.wap.wbmp", source.toByteArray()
        );

        IllegalArgumentException exception = assertThrows(IllegalArgumentException.class,
                () -> service(mock(ImageRepository.class), mock(S3StorageService.class)).process(file, 75));

        assertEquals("File format is not supported. Use JPEG, PNG, GIF, BMP, or TIFF", exception.getMessage());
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
        ProcessedImageResponse result = service(imageRepository, mock(S3StorageService.class)).process(file, 20);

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
    void compositesTransparentPngOverWhiteBeforeJpegCompression() throws IOException {
        BufferedImage image = new BufferedImage(256, 256, BufferedImage.TYPE_INT_ARGB);
        Random random = new Random(42);
        for (int y = 0; y < image.getHeight(); y++) {
            for (int x = 0; x < image.getWidth(); x++) {
                int alpha = x >= 40 && x < 100 && y >= 40 && y < 100 ? 0 : 255;
                int rgb = random.nextInt(0x1000000);
                image.setRGB(x, y, (alpha << 24) | rgb);
            }
        }

        ByteArrayOutputStream source = new ByteArrayOutputStream();
        ImageIO.write(image, "png", source);
        MockMultipartFile file = new MockMultipartFile(
                "file", "transparent.png", "image/png", source.toByteArray()
        );

        ProcessedImageResponse result = service(
                mock(ImageRepository.class), mock(S3StorageService.class)
        ).process(file, 100);

        assertEquals("image/jpeg", result.contentType());
        assertTrue(!result.originalRetained());
        BufferedImage decoded = ImageIO.read(new java.io.ByteArrayInputStream(result.imageData()));
        Color transparentPixel = new Color(decoded.getRGB(70, 70));
        assertTrue(transparentPixel.getRed() > 240);
        assertTrue(transparentPixel.getGreen() > 240);
        assertTrue(transparentPixel.getBlue() > 240);
    }

    @Test
    void retainsOriginalWhenJpegOutputWouldBeLarger() throws IOException {
        BufferedImage image = new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream source = new ByteArrayOutputStream();
        ImageIO.write(image, "png", source);
        byte[] originalBytes = source.toByteArray();
        MockMultipartFile file = new MockMultipartFile(
                "file", "tiny.png", "image/png", originalBytes
        );

        ProcessedImageResponse result = service(
                mock(ImageRepository.class), mock(S3StorageService.class)
        ).process(file, 100);

        assertTrue(result.originalRetained());
        assertEquals("image/png", result.contentType());
        assertArrayEquals(originalBytes, result.imageData());
        assertEquals(originalBytes.length, result.compressedSize());
        assertEquals(0, result.percentSaved());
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

        ProcessedImageResponse result = service(mock(ImageRepository.class), mock(S3StorageService.class)).process(file, 101);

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
        assertEquals(jpeg.length, result.compressedSize());
        assertEquals(60, result.quality());
        assertEquals("/api/images/" + id + "/content", result.downloadUrl());
        verify(s3StorageService).uploadImage(eq(jpeg), argThat(key -> key.startsWith("compressed/")), eq("image/jpeg"));
        verify(imageRepository).save(argThat(image -> image.getUser() == owner));
    }

    @Test
    void savesRetainedOriginalImageWithItsContentTypeAndExtension() throws IOException {
        BufferedImage image = new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, "png", output);
        byte[] png = output.toByteArray();
        MockMultipartFile file = new MockMultipartFile("file", "tiny-original.png", "image/png", png);
        ImageRepository imageRepository = mock(ImageRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        S3StorageService s3StorageService = mock(S3StorageService.class);
        User owner = new User("person@example.com", "encoded-password");
        when(userRepository.findByEmail(owner.getEmail())).thenReturn(Optional.of(owner));
        when(imageRepository.save(any(Image.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service(imageRepository, userRepository, s3StorageService)
                .save(file, png.length, 100, owner.getEmail());

        verify(s3StorageService).uploadImage(eq(png), argThat(key -> key.matches("compressed/.+\\.png")), eq("image/png"));
        verify(imageRepository).save(argThat(savedImage ->
                savedImage.getContentType().equals("image/png")
                        && savedImage.getFileName().equals("tiny-original.png")));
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
