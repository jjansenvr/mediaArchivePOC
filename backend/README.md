# Video Viewer Backend (Spring Boot)

Spring Boot API for issuing AWS S3 pre-signed URLs with folder-based access control.

## Features

- Issue pre-signed GET URLs for objects in an S3 bucket
- Enforce access by folder (S3 key prefix) per API key
- Configurable via `application.yml`
- CORS enabled for the frontend dev server
- OpenAPI/Swagger UI included

## Build & Run

Prereqs: Java 17+, Maven, and AWS credentials available to the process (env vars, shared config, or instance role).

```bash
cd backend
mvn spring-boot:run
```

Swagger UI: `http://localhost:8080/swagger-ui/index.html`

## Configuration

Edit `src/main/resources/application.yml`:

```yaml
app:
  region: eu-west-1
  bucket: your-bucket-name
  api-key-to-prefix:
    demo-key-1: tenant-a/
    demo-key-2: tenant-b/private/

cors:
  allowed-origins: "http://localhost:5500, http://127.0.0.1:5500"
  allowed-methods: "GET,POST,OPTIONS"
  allowed-headers: "*"
```

- `api-key-to-prefix` maps incoming `X-API-Key` values to an allowed S3 key prefix.
- Ensure your AWS credentials have permission: `s3:GetObject` for the bucket and prefixes.

## API

### POST `/api/presign/get`
Request body:
```json
{ "key": "tenant-a/path/to/master.m3u8" }
```
Headers:
- `X-API-Key: demo-key-1`

Response 200:
```json
{ "url": "https://...", "expiresInSeconds": 900 }
```

Errors: 400 (missing key), 403 (invalid key or prefix mismatch).

## Security Notes

- Do not hardcode API keys in source control for production. Use environment-specific config.
- Consider rotating keys and logging usage.
- For write access or listing, add dedicated endpoints and limit permissions appropriately.
