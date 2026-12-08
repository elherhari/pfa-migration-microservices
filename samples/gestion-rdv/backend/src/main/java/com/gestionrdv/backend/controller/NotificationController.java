package com.gestionrdv.backend.controller;

import com.gestionrdv.backend.dto.NotificationDTO;
import com.gestionrdv.backend.entity.Notification;
import com.gestionrdv.backend.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class NotificationController {

    private final NotificationRepository notificationRepository;

    // Notifications d'un client
    @GetMapping("/client/{clientId}")
    public List getByClient(@PathVariable Long clientId) {
        return notificationRepository.findByClientId(clientId)
                .stream()
                .map(NotificationDTO::fromEntity)
                .collect(Collectors.toList());
    }

    // Notifications d'un employé
    @GetMapping("/employe/{employeId}")
    public List getByEmploye(@PathVariable Long employeId) {
        return notificationRepository.findByEmployeId(employeId)
                .stream()
                .map(NotificationDTO::fromEntity)
                .collect(Collectors.toList());
    }

    // Marquer une notification comme lue
    @PutMapping("/{id}/lire")
    public ResponseEntity marquerLue(@PathVariable Integer id) {
        Notification notif = notificationRepository.findById(id)
                .orElseThrow(() -> new com.gestionrdv.backend.exception
                        .ResourceNotFoundException("Notification non trouvée"));
        notif.setStatut(Notification.Statut.LU);
        return ResponseEntity.ok(
                NotificationDTO.fromEntity(notificationRepository.save(notif)));
    }
}