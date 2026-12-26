package com.saferoute.notificationservice.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${notification.mail.enabled:false}")
    private boolean mailEnabled;

    @Value("${notification.mail.from:noreply@saferoute.com}")
    private String fromAddress;

    @Value("${notification.mail.subject-prefix:[SafeRoute]}")
    private String subjectPrefix;

    /**
     * Envoie un email de notification de façon asynchrone (non-bloquant).
     *
     * @param toEmail     adresse email du destinataire
     * @param subject     sujet du message
     * @param body        corps du message en texte brut
     * @return Mono<Boolean> true si envoyé, false si désactivé ou erreur
     */
    public Mono<Boolean> sendNotificationEmail(String toEmail, String subject, String body) {
        if (!mailEnabled) {
            log.debug("Email désactivé — notification NON envoyée à {}", toEmail);
            return Mono.just(false);
        }

        return Mono.fromCallable(() -> {
            try {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setFrom(fromAddress);
                message.setTo(toEmail);
                message.setSubject(subjectPrefix + " " + subject);
                message.setText(body);
                mailSender.send(message);
                log.info("Email envoyé à {} — sujet: {}", toEmail, subject);
                return true;
            } catch (Exception e) {
                log.error("Échec envoi email à {} : {}", toEmail, e.getMessage());
                return false;
            }
        }).subscribeOn(Schedulers.boundedElastic());
    }
}
