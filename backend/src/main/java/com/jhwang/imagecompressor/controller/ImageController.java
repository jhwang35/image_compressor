package com.jhwang.imagecompressor.controller;

import com.jhwang.imagecompressor.dto.ImageResponseDTO;
import com.jhwang.imagecompressor.service.ImageProcessingService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.UUID;

@RestController
@RequestMapping("/api/images")
public class ImageController {
    private final ImageProcessingService imageProcessingService;

    public ImageController(ImageProcessingService imageProcessingService){
        this.imageProcessingService = imageProcessingService;
    }

    @PostMapping("/process")
    public ResponseEntity<byte[]> processImage(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "quality", defaultValue = "75") int quality
    ) throws IOException {

        ImageResponseDTO result = imageProcessingService.process(file, quality);
        String key = "compressed/" + UUID.randomUUID() + result.fileName();


        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(result.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + file.getOriginalFilename() + "\"")
                .body(result.imageData());
    }

    private MediaType resolveContentType(String contentType) {
        if (contentType == null || contentType.isBlank()) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }

        try {
            return MediaType.parseMediaType(contentType);
        } catch (IllegalArgumentException exception) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }
    }
}
