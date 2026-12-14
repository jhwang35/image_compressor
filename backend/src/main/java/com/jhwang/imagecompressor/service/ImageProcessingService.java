package com.jhwang.imagecompressor.service;

import com.jhwang.imagecompressor.dto.ImageResponse;
import com.jhwang.imagecompressor.dto.SavedImageResponse;
import com.jhwang.imagecompressor.entity.Image;
import com.jhwang.imagecompressor.entity.User;
import com.jhwang.imagecompressor.repository.ImageRepository;
import com.jhwang.imagecompressor.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ImageProcessingService {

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

    public ImageResponse process(MultipartFile file, int quality) throws IOException {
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

        BufferedImage bufferedImage = ImageIO.read(file.getInputStream());
        if (bufferedImage == null) {
            throw new IllegalArgumentException("File is not a supported image");
        }

        // get writer ready to compress
        java.util.Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpg");
        if (!writers.hasNext()) {
            throw new IllegalStateException("No JPEG image writer is available");
        }

        // create output stream and write to it
        try (ByteArrayOutputStream output = new ByteArrayOutputStream();
             ImageOutputStream imageOutput = ImageIO.createImageOutputStream(output)) {
            ImageWriter writer = writers.next();

            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality((float) quality / 100);

            writer.setOutput(imageOutput);
            writer.write(null, new javax.imageio.IIOImage(bufferedImage, null, null), param);
            writer.dispose();

            byte[] imageData = output.toByteArray();
            long compressedSize = imageData.length;
            double percentSaved =
                    ((double) (originalSize - compressedSize) / originalSize) * 100;

            return new ImageResponse(
                    fileName,
                    "image/jpeg",
                    imageData,
                    originalSize,
                    compressedSize,
                    percentSaved,
                    quality
            );
        }
    }

    public ImageResponse process(MultipartFile file) throws IOException {
        return process(file, 75);
    }

    public List<SavedImageResponse> findSavedImages(String userEmail) {
        return imageRepository.findAllByUser_EmailOrderByCreationDateDesc(userEmail).stream()
                .map(this::toSavedImageResponse)
                .collect(Collectors.toList());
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
        if (imageData.length < 3
                || imageData[0] != (byte) 0xFF
                || imageData[1] != (byte) 0xD8
                || imageData[2] != (byte) 0xFF
                || ImageIO.read(new ByteArrayInputStream(imageData)) == null) {
            throw new IllegalArgumentException("File is not a valid JPEG image");
        }

        String fileName = file.getOriginalFilename();
        if (fileName == null || fileName.isBlank()) {
            fileName = "image.jpg";
        }
        String contentType = "image/jpeg";
        String s3Key = "compressed/" + UUID.randomUUID() + ".jpg";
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
                image.getContentType(),
                image.getOriginalSize(),
                image.getCompressedSize(),
                image.getQuality(),
                image.getCreatedAt()
        );
    }
}
