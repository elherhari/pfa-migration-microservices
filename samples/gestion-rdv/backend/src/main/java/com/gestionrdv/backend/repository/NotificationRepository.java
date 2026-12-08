package com.gestionrdv.backend.repository;

import com.gestionrdv.backend.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Integer> {
    List<Notification> findByClientId(Long clientId);
    List<Notification> findByEmployeId(Long employeId);
}