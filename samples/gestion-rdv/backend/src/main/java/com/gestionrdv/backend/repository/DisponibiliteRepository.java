package com.gestionrdv.backend.repository;

import com.gestionrdv.backend.entity.Disponibilite;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DisponibiliteRepository extends JpaRepository<Disponibilite, Integer> {
    List<Disponibilite> findByEmployeId(Long employeId);
    List<Disponibilite> findByType(Disponibilite.TypeDisponibilite type);
}