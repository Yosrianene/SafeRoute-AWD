package com.saferoute.feedback.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "feedback",
       uniqueConstraints = @UniqueConstraint(name = "uk_feedback_user_cible", columnNames = {"user_id", "type_cible", "cible_id"}))
@Getter @Setter @NoArgsConstructor
public class Feedback {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 36) private String userId;

    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 10)
    private TypeCible typeCible;

    /** En texte : l'id d'une zone est une chaîne (MS5 / MongoDB). */
    @Column(nullable = false, length = 36) private String cibleId;

    @Column(nullable = false) private int note;
    @Column(length = 500) private String commentaire;
    private LocalDateTime date;
}
