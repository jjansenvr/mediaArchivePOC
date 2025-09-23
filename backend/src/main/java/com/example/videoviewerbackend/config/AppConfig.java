package com.example.videoviewerbackend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.util.Map;

@Configuration
@ConfigurationProperties(prefix = "app")
public class AppConfig {
    /**
     * The AWS region, e.g. eu-west-1
     */
    private String region;

    /**
     * The S3 bucket name storing the content
     */
    private String bucket;

    /**
     * Mapping of API key to allowed S3 key prefix (folder)
     */
    private Map<String, String> apiKeyToPrefix;

    public String getRegion() {
        return region;
    }

    public void setRegion(String region) {
        this.region = region;
    }

    public String getBucket() {
        return bucket;
    }

    public void setBucket(String bucket) {
        this.bucket = bucket;
    }

    public Map<String, String> getApiKeyToPrefix() {
        return apiKeyToPrefix;
    }

    public void setApiKeyToPrefix(Map<String, String> apiKeyToPrefix) {
        this.apiKeyToPrefix = apiKeyToPrefix;
    }
}


