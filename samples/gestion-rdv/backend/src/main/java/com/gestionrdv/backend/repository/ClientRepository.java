package com.gestionrdv.backend.repository;

import com.gestionrdv.backend.entity.Client;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClientRepository extends JpaRepository<Client, Long> {
}