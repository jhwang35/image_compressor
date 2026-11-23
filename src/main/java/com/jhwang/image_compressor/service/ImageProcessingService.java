package com.jhwang.image_compressor.service;

import com.jhwang.image_compressor.DTO.ImageResponseDTO;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

@Service
public class ImageProcessingService {
    public ImageResponseDTO process(MultipartFile file, int quality) throws IOException {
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
            double percentSaved = ((double) compressedSize / originalSize) * 100;

            return new ImageResponseDTO(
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

    public ImageResponseDTO process(MultipartFile file) throws IOException {
        return process(file, 75);
    }
}
