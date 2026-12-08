package com.gestionrdv.backend.repository;

import com.gestionrdv.backend.entity.Administrateur;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AdministrateurRepository extends JpaRepository<Administrateur, Long> {
}