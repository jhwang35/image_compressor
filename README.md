# Image Compressor

A Spring Boot service that compresses uploaded images into JPEG files. It includes a small browser interface and a REST endpoint for programmatic use.

## Features

- Upload an image and download a compressed JPEG.
- Choose JPEG quality from 0 to 100.
- Browser UI served from `/`.
- REST API under `/images`.
- JPA entities for image metadata and users.
- AWS S3 client configuration for image storage integration.

## Requirements

- Java 21
- Maven, or the included Maven Wrapper
- A database supported by the configured JDBC driver
- AWS credentials configured through the AWS SDK credential chain when S3 is used

## Getting started

1. Clone the repository and enter the project directory.
2. Provide the configuration values expected by `src/main/resources/application.properties`.
3. Start the application:

   ```bash
   ./mvnw spring-boot:run
   ```

   On Windows, use:

   ```powershell
   .\mvnw.cmd spring-boot:run
   ```

4. Open [http://localhost:8080](http://localhost:8080) and upload an image.

To build a runnable JAR:

```bash
./mvnw clean package
java -jar target/image-compressor-0.0.1-SNAPSHOT.jar
```

## Configuration

The application reads these values from environment variables:

| Variable | Purpose |
| --- | --- |
| `AWS_REGION` | AWS region used by the S3 client |
| `AWS_S3_BUCKET` | S3 bucket configuration |
| `DB_URL` | Database JDBC URL |
| `DB_USERNAME` | Database username |

AWS access credentials should be supplied using the standard AWS SDK credential chain, such as an AWS profile or `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`. Do not commit credentials or local environment files.

## API

### Compress an image

`POST /images/process`

Send a `multipart/form-data` request with:

- `file` - the image to compress
- `quality` - optional integer from 0 to 100; defaults to `75`

Example:

```bash
curl -X POST http://localhost:8080/images/process \
  -F "file=@./photo.png" \
  -F "quality=75" \
  -o photo-compressed.jpg
```

The response contains the compressed JPEG bytes and uses an attachment download response. Unsupported or empty files are rejected.

## Testing

Run the test suite with:

```bash
./mvnw test
```

## Project structure

```text
src/main/java/     Application, controllers, services, entities, and configuration
src/main/resources/ Configuration and the static browser UI
src/test/java/     Unit and web-layer tests
```

## License

No license has been specified for this project.
