package com.example.videoviewerbackend.service;

import com.example.videoviewerbackend.config.AppConfig;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;

import java.net.URL;
import java.time.Duration;

@Service
public class S3PresignService {

    private final AppConfig appConfig;
    private final S3Presigner presigner;

    public S3PresignService(AppConfig appConfig) {
        this.appConfig = appConfig;
        AwsCredentialsProvider creds = DefaultCredentialsProvider.create();
        Region region = Region.of(appConfig.getRegion());
        this.presigner = S3Presigner.builder()
                .credentialsProvider(creds)
                .region(region)
                .serviceConfiguration(S3Configuration.builder().build())
                .build();
    }

    public URL presignGet(String objectKey, Duration ttl) {
        GetObjectRequest get = GetObjectRequest.builder()
                .bucket(appConfig.getBucket())
                .key(objectKey)
                .build();

        GetObjectPresignRequest preReq = GetObjectPresignRequest.builder()
                .getObjectRequest(get)
                .signatureDuration(ttl)
                .build();

        PresignedGetObjectRequest pre = presigner.presignGetObject(preReq);
        return pre.url();
    }
}


