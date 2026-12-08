package com.gestionrdv.backend.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "client")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
@PrimaryKeyJoinColumn(name = "id")
public class Client extends Utilisateur {

    @Column(length = 20)
    private String telephone;

    @Column(columnDefinition = "TEXT")
    private String preferences;
}