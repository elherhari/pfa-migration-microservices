package com.gestionrdv.backend.service;

import com.gestionrdv.backend.entity.*;
import com.gestionrdv.backend.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public void notifierClient(Client client, String message) {
        Notification notif = new Notification();
        notif.setClient(client);
        notif.setType("RDV");
        notif.setMessage(message);
        notif.setDateEnvoi(LocalDateTime.now());
        notif.setStatut(Notification.Statut.ENVOYE);
        notificationRepository.save(notif);
    }

    public void notifierEmploye(Employe employe, String message) {
        Notification notif = new Notification();
        notif.setEmploye(employe);
        notif.setType("RDV");
        notif.setMessage(message);
        notif.setDateEnvoi(LocalDateTime.now());
        notif.setStatut(Notification.Statut.ENVOYE);
        notificationRepository.save(notif);
    }
}