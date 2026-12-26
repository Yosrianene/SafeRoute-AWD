package com.saferoute.riskzoneservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * MS5 - Risk Zone Service.
 * Turns validated incidents (from MS2) into risk zones stored in MongoDB.
 */
@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
public class RiskzoneServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(RiskzoneServiceApplication.class, args);
    }
}
