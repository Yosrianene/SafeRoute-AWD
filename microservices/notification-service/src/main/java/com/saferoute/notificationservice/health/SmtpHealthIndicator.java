package com.saferoute.notificationservice.health;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;

/**
 * HealthIndicator personnalisé pour le serveur SMTP.
 * Relié à Eureka via eureka.client.healthcheck.enabled=true :
 * si l'envoi d'email est activé et que le serveur SMTP est injoignable,
 * /actuator/health passe DOWN et Eureka retire l'instance.
 */
@Component
@RequiredArgsConstructor
public class SmtpHealthIndicator implements HealthIndicator {

    private final JavaMailSender mailSender;

    @Value("${notification.mail.enabled:false}")
    private boolean mailEnabled;

    @Value("${spring.mail.host:localhost}")
    private String mailHost;

    @Value("${spring.mail.port:587}")
    private int mailPort;

    @Override
    public Health health() {
        if (!mailEnabled) {
            return Health.up()
                    .withDetail("smtp", "disabled (dev mode)")
                    .withDetail("host", mailHost)
                    .withDetail("port", mailPort)
                    .build();
        }

        try {
            if (mailSender instanceof JavaMailSenderImpl impl) {
                impl.testConnection();
            }
            return Health.up()
                    .withDetail("smtp", "reachable")
                    .withDetail("host", mailHost)
                    .withDetail("port", mailPort)
                    .build();
        } catch (Exception ex) {
            return Health.down(ex)
                    .withDetail("smtp", "unreachable")
                    .withDetail("host", mailHost)
                    .withDetail("port", mailPort)
                    .build();
        }
    }
}
