package com.jhwang.imagecompressor;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
        "aws.region=us-east-1",
        "aws.s3.bucket=test-bucket",
        "spring.datasource.url=jdbc:h2:mem:image-compressor-test;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "jwt.secret=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
})
class ImageCompressorApplicationTests {

	@Test
	void contextLoads() {
	}

}
