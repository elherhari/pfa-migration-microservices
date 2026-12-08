package com.gestionrdv.backend.repository;

import com.gestionrdv.backend.entity.RendezVous;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RendezVousRepository extends JpaRepository<RendezVous, Integer> {
    List<RendezVous> findByClientId(Long clientId);
    List<RendezVous> findByEmployeId(Long employeId);
}