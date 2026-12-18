package com.jhwang.imagecompressor.service;

import com.jhwang.imagecompressor.dto.ProcessedImageResponse;
import com.jhwang.imagecompressor.dto.ImageDownload;
import com.jhwang.imagecompressor.dto.SavedImageResponse;
import com.jhwang.imagecompressor.entity.Image;
import com.jhwang.imagecompressor.entity.User;
import com.jhwang.imagecompressor.repository.ImageRepository;
import com.jhwang.imagecompressor.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.S3Exception;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;


@Service
public class ImageProcessingService {
    private static final long MAX_PIXELS = 40_000_000L;
    private static final Set<String> SUPPORTED_IMAGE_FORMATS = Set.of(
            "jpeg", "jpg", "png", "gif", "bmp", "tif", "tiff"
    );

    private final ImageRepository imageRepository;
    private final UserRepository userRepository;
    private final S3StorageService s3StorageService;

    public ImageProcessingService(
            ImageRepository imageRepository,
            UserRepository userRepository,
            S3StorageService s3StorageService
    ) {
        this.imageRepository = imageRepository;
        this.userRepository = userRepository;
        this.s3StorageService = s3StorageService;
    }

    public ProcessedImageResponse process(MultipartFile file, int quality) throws IOException {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }
        if (file.getSize() <= 0) {
            throw new IllegalArgumentException("File Size is less than 1");
        }

        String fileName = file.getOriginalFilename();
        long originalSize = file.getSize();

        if (quality < 0 || quality > 100) {
            quality = 75;
        }

        // check image size before processing
        BufferedImage bufferedImage = readSafely(file);

        BufferedImage jpegImage = new BufferedImage(
                bufferedImage.getWidth(),
                bufferedImage.getHeight(),
                BufferedImage.TYPE_INT_RGB
        );
        Graphics2D graphics = jpegImage.createGraphics();
        graphics.setColor(Color.WHITE);
        graphics.fillRect(0, 0, jpegImage.getWidth(), jpegImage.getHeight());
        graphics.drawImage(bufferedImage, 0, 0, null);
        graphics.dispose();

        // get writer ready to compress
        java.util.Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpg");
        if (!writers.hasNext()) {
            throw new IllegalStateException("No JPEG image writer is available");
        }

        // create output stream and write to it
        try (ByteArrayOutputStream output = new ByteArrayOutputStream();
             ImageOutputStream imageOutput = ImageIO.createImageOutputStream(output)) {

            ImageWriter writer = writers.next();
            try {
                System.out.println("Read:  " + Arrays.toString(ImageIO.getReaderFormatNames()));
                System.out.println("Write: " + Arrays.toString(ImageIO.getWriterFormatNames()));
                ImageWriteParam param = writer.getDefaultWriteParam();
                param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                param.setCompressionQuality((float) quality / 100);

                writer.setOutput(imageOutput);
                writer.write(null, new javax.imageio.IIOImage(jpegImage, null, null), param);
            } finally {
                writer.dispose();
            }

            byte[] compressedImage = output.toByteArray();
            boolean originalRetained = compressedImage.length >= originalSize;
            byte[] imageData = originalRetained ? file.getBytes() : compressedImage;
            String contentType = originalRetained
                    ? file.getContentType()
                    : "image/jpeg";
            if (contentType == null || contentType.isBlank()) {
                contentType = "application/octet-stream";
            }
            long compressedSize = imageData.length;
            double percentSaved =
                    ((double) (originalSize - compressedSize) / originalSize) * 100;

            return new ProcessedImageResponse(
                    fileName,
                    contentType,
                    imageData,
                    originalSize,
                    compressedSize,
                    percentSaved,
                    quality,
                    originalRetained
            );
        }
    }

    public ProcessedImageResponse process(MultipartFile file) throws IOException {
        return process(file, 75);
    }

    public List<SavedImageResponse> findSavedImages(String userEmail) {
        return imageRepository.findAllByUser_EmailOrderByCreationDateDesc(userEmail).stream()
                .map(this::toSavedImageResponse)
                .collect(Collectors.toList());
    }

    public ImageDownload openSavedImage(UUID imageId, String userEmail) {
        Image image = imageRepository.findByIdAndUser_Email(imageId, userEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        try {
            return new ImageDownload(
                    image.getFileName(),
                    image.getContentType(),
                    s3StorageService.getImage(image.getS3Key())
            );
        } catch (NoSuchKeyException exception) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Saved image content is missing from storage",
                    exception
            );
        } catch (S3Exception exception) {
            if (exception.statusCode() == HttpStatus.NOT_FOUND.value()) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Saved image content is missing from storage",
                        exception
                );
            }
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to load saved image content",
                    exception
            );
        }
    }

    public void deleteSavedImage(UUID imageId, String userEmail) {
        Image image = imageRepository.findByIdAndUser_Email(imageId, userEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        s3StorageService.deleteImage(image.getS3Key());
        imageRepository.delete(image);
    }

    public SavedImageResponse save(MultipartFile file, long originalSize, int quality, String userEmail)
            throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Compressed image is required");
        }
        if (originalSize <= 0) {
            throw new IllegalArgumentException("Original image size must be greater than zero");
        }
        if (quality < 0 || quality > 100) {
            quality = 75;
        }
        if (userEmail == null || userEmail.isBlank()) {
            throw new IllegalArgumentException("Authenticated user is required");
        }

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalStateException("Authenticated user was not found"));

        byte[] imageData = file.getBytes();
        readSafely(file);

        String fileName = file.getOriginalFilename();
        if (fileName == null || fileName.isBlank()) {
            fileName = "image.jpg";
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.toLowerCase(java.util.Locale.ROOT).startsWith("image/")) {
            throw new IllegalArgumentException("File must have an image content type");
        }
        String extension = fileName.lastIndexOf('.') >= 0
                ? fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase(java.util.Locale.ROOT)
                : "";
        if (!extension.matches("[a-z0-9]{1,10}")) {
            extension = "img";
        }
        String s3Key = "compressed/" + UUID.randomUUID() + "." + extension;
        long compressedSize = imageData.length;

        s3StorageService.uploadImage(imageData, s3Key, contentType);
        try {
            Image image = imageRepository.save(new Image(
                    fileName,
                    contentType,
                    originalSize,
                    compressedSize,
                    quality,
                    s3Key,
                    user
            ));
            return toSavedImageResponse(image);
        } catch (RuntimeException exception) {
            try {
                s3StorageService.deleteImage(s3Key);
            } catch (RuntimeException cleanupException) {
                exception.addSuppressed(cleanupException);
            }
            throw exception;
        }
    }

    private SavedImageResponse toSavedImageResponse(Image image) {
        return new SavedImageResponse(
                image.getId(),
                image.getFileName(),
                image.getCompressedSize(),
                image.getQuality(),
                image.getCreatedAt(),
                "/api/images/" + image.getId() + "/content"
        );
    }

    // checks if the image is valid and not too large, returns BufferedImage if valid
    private BufferedImage readSafely(MultipartFile file) throws IOException {
        try (InputStream in = file.getInputStream();
             ImageInputStream iis = ImageIO.createImageInputStream(in)) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(iis);
            if (!readers.hasNext()) {
                throw new IllegalArgumentException("File is not a supported image");
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(iis);
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!SUPPORTED_IMAGE_FORMATS.contains(format)) {
                    throw new IllegalArgumentException(
                            "File format is not supported. Use JPEG, PNG, GIF, BMP, or TIFF"
                    );
                }
                long pixels = (long) reader.getWidth(0) * reader.getHeight(0);
                if (pixels <= 0 || pixels > MAX_PIXELS) {
                    throw new IllegalArgumentException("Invalid or too large image dimensions");
                }
                return reader.read(0);
            } finally {
                reader.dispose();
            }
        }
    }
}
