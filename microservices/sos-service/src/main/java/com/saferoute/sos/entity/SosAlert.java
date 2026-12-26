package com.saferoute.sos.entity;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.saferoute.sos.client.dto.UserEmergencyContactDto;

import javax.persistence.*;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "sos_alerts")
public class SosAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    /** Identifiant Keycloak (JWT sub) pour l'intégration avec MS1/MS2/MS3/MS6. */
    @Column(length = 64)
    private String keycloakId;

    @Column(nullable = false)
    private Double latitude;

    @Column(nullable = false)
    private Double longitude;

    @Column(length = 1000)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SosStatus statut = SosStatus.ACTIVE;

    @Column(nullable = false)
    private LocalDateTime date;

    /** Contacts d'urgence prévenus lors du déclenchement (récupérés depuis MS1 user-service). */
    @Transient
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private List<UserEmergencyContactDto> notifiedContacts;

    /** Origine des contacts prévenus : MS1_USER_SERVICE ou LOCAL_FALLBACK. */
    @Transient
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String contactsSource;

    public SosAlert() {
        this.date = LocalDateTime.now();
    }

    public SosAlert(Long userId, Double latitude, Double longitude, String message) {
        this.userId = userId;
        this.latitude = latitude;
        this.longitude = longitude;
        this.message = message;
        this.statut = SosStatus.ACTIVE;
        this.date = LocalDateTime.now();
    }

    public SosAlert(Long id, Long userId, Double latitude, Double longitude, String message, SosStatus statut, LocalDateTime date) {
        this.id = id;
        this.userId = userId;
        this.latitude = latitude;
        this.longitude = longitude;
        this.message = message;
        this.statut = statut;
        this.date = date;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public SosStatus getStatut() {
        return statut;
    }

    public void setStatut(SosStatus statut) {
        this.statut = statut;
    }

    public LocalDateTime getDate() {
        return date;
    }

    public void setDate(LocalDateTime date) {
        this.date = date;
    }

    public String getKeycloakId() {
        return keycloakId;
    }

    public void setKeycloakId(String keycloakId) {
        this.keycloakId = keycloakId;
    }

    public List<UserEmergencyContactDto> getNotifiedContacts() {
        return notifiedContacts;
    }

    public void setNotifiedContacts(List<UserEmergencyContactDto> notifiedContacts) {
        this.notifiedContacts = notifiedContacts;
    }

    public String getContactsSource() {
        return contactsSource;
    }

    public void setContactsSource(String contactsSource) {
        this.contactsSource = contactsSource;
    }
}
