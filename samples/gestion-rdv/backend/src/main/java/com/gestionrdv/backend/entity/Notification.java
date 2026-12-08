package com.gestionrdv.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "notification")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "client_id")
    private Client client;

    @ManyToOne
    @JoinColumn(name = "employe_id")
    private Employe employe;

    @JsonIgnore
    @ManyToOne
    @JoinColumn(name = "rdv_id")
    private RendezVous rendezVous;

    @Column(nullable = false, length = 50)
    private String type;

    @Column(name = "date_envoi")
    private LocalDateTime dateEnvoi = LocalDateTime.now();

    @Enumerated(EnumType.STRING)
    private Statut statut = Statut.ENVOYE;

    @Column(columnDefinition = "TEXT")
    private String message;

    public enum Statut {
        ENVOYE, LU, ECHOUE
    }
}