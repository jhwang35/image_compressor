# Image Compressor

An image-compression service with a Spring Boot REST API and a React/Vite browser client.

## Features

- Register and sign in; protected API operations use bearer-token authentication.
- Compress JPEG, PNG, GIF, BMP, and TIFF images with a quality setting from 0 to 100.
- Return the original file when JPEG re-encoding would not reduce its size.
- Save compressed JPEGs to a personal gallery, preview them full-size, download them, or delete them.
- Store saved-image content in AWS S3 and metadata in a relational database.
- Style the browser client with Tailwind CSS, with custom CSS for the decorative artwork.

## Requirements

- Java 21
- Node.js and npm compatible with Vite 8
- Docker Engine and Docker Compose
- AWS credentials configured through the AWS SDK credential chain when S3 is used

## Getting started

1. Create a root-level `.env` file with the values described under [Configuration](#configuration).
2. Start PostgreSQL from the repository root:

   ```bash
   docker compose up -d db
   ```

3. Start the backend in one terminal:

   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```

   On Windows, use:

   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```

4. Start the frontend in another terminal:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

5. Open [http://localhost:5173](http://localhost:5173). The Vite development server proxies `/api` requests to the backend at `http://localhost:8080`.

Build the frontend with `npm run build` from `frontend`; generated files are written to `frontend/dist`. The frontend build is not currently copied into the Spring Boot static resources automatically.

To build a runnable backend JAR:

```bash
cd backend
./mvnw clean package
java -jar target/image-compressor-0.0.1-SNAPSHOT.jar
```

## Run the full stack with Docker Compose

With the root `.env` file configured, build and start the frontend, backend, and PostgreSQL services:

```bash
docker compose up --build -d
```

Open [http://localhost:5173](http://localhost:5173). Nginx serves the frontend, proxies `/api` requests to Spring Boot, and serves the React app for client-side routes. PostgreSQL is available on `localhost:5432` for local database tools and is only bound to the host's loopback interface.

Use `docker compose logs -f` to view service logs and `docker compose down` to stop the stack. The PostgreSQL volume is retained when the stack is stopped.

For an EC2 host, set `FRONTEND_PORT=80` in the root `.env` file and configure the instance security group accordingly. Use an EC2 IAM role for S3 access rather than putting AWS credentials in the image. This Compose setup does not configure HTTPS; use a TLS-terminating load balancer or reverse proxy for public production traffic.

## Configuration

The application reads configuration from environment variables. A root-level `.env` file is loaded by the backend when it is started from the `backend` directory.

| Variable | Purpose |
| --- | --- |
| `DB_USERNAME` | PostgreSQL username |
| `DB_PASSWORD` | PostgreSQL password |
| `JWT_SECRET` | Secret used to sign authentication tokens |
| `AWS_REGION` | AWS region used by the S3 client |
| `AWS_S3_BUCKET` | S3 bucket used for saved images |
| `FRONTEND_PORT` | Host port for the frontend container; defaults to `5173` |

AWS access credentials should be supplied using the standard AWS SDK credential chain, such as an AWS profile or `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`. Do not commit credentials or local environment files.

## API

Registration and login are public:

- `POST /api/auth/register` — JSON body with `email` and `password`.
- `POST /api/auth/login` — JSON body with `email` and `password`; returns an authentication token.

All image endpoints require `Authorization: Bearer <token>`:

- `POST /api/images/process` — multipart fields `file` and optional `quality` (0–100; defaults to `75`). Returns image bytes and size/result headers, including `X-Original-Retained`.
- `POST /api/images/save` — multipart fields `file`, `originalSize`, and `quality`; saves the compressed image.
- `GET /api/images` — lists the authenticated user's saved-image metadata.
- `GET /api/images/{imageId}/content` — streams a saved image.
- `DELETE /api/images/{imageId}` — deletes a saved image and returns `204 No Content`.

The processing endpoint accepts JPEG, PNG, GIF, BMP, and TIFF images, and normally returns JPEG output. If JPEG re-encoding would make the file larger, it returns the original instead. Unsupported or empty files are rejected.

Example (replace `$TOKEN` with the token returned by login):

```bash
curl -X POST http://localhost:8080/api/images/process \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@./photo.png" \
  -F "quality=75" \
  -o photo-processed
```

## Testing

Run backend lint and verification from `backend`:

```bash
./mvnw checkstyle:check
./mvnw verify
```

Run frontend lint, tests, and build from `frontend`:

```bash
npm run lint
npm test
npm run build
```

## Project structure

```text
backend/src/main/java/       Controllers, services, entities, and configuration
backend/src/main/resources/  Backend configuration and static resources
frontend/src/                React application and Tailwind styles
frontend/src/test/           Frontend tests
```

## License

No license has been specified for this project.
