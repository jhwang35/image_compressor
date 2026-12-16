package com.jhwang.imagecompressor.dto;

import java.io.InputStream;

public record ImageDownload(String fileName, String contentType, InputStream content) { }
