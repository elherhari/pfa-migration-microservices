package com.gestionrdv.backend.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.PrimaryKeyJoinColumn;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "administrateur")
@Getter @Setter
@PrimaryKeyJoinColumn(name = "id")
public class Administrateur extends Utilisateur {
}