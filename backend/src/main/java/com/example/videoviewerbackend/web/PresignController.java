package com.example.videoviewerbackend.web;

import com.example.videoviewerbackend.config.AppConfig;
import com.example.videoviewerbackend.service.S3PresignService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.net.URL;
import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/presign")
@Validated
public class PresignController {

    private final S3PresignService s3PresignService;
    private final AppConfig appConfig;

    public PresignController(S3PresignService s3PresignService, AppConfig appConfig) {
        this.s3PresignService = s3PresignService;
        this.appConfig = appConfig;
    }

    @PostMapping("/get")
    public ResponseEntity<?> presignGet(
            @RequestHeader(name = "X-API-Key", required = true) String apiKey,
            @RequestBody Map<String, String> body
    ) {
        String requestedKey = body.get("key");
        if (requestedKey == null || requestedKey.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Missing 'key' in request body"));
        }

        String allowedPrefix = appConfig.getApiKeyToPrefix() != null ? appConfig.getApiKeyToPrefix().get(apiKey) : null;
        if (allowedPrefix == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Invalid API key"));
        }

        // Normalize and enforce prefix
        String normalizedKey = requestedKey.startsWith("/") ? requestedKey.substring(1) : requestedKey;
        String normalizedPrefix = allowedPrefix.endsWith("/") ? allowedPrefix : allowedPrefix + "/";
        if (!normalizedKey.startsWith(normalizedPrefix)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access to requested key is not allowed for this API key"));
        }

        URL url = s3PresignService.presignGet(normalizedKey, Duration.ofMinutes(15));
        return ResponseEntity.ok(Map.of(
                "url", url.toString(),
                "expiresInSeconds", 15 * 60
        ));
    }
}


