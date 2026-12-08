package com.gestionrdv.backend.repository;

import com.gestionrdv.backend.entity.Employe;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmployeRepository extends JpaRepository<Employe, Long> {
}