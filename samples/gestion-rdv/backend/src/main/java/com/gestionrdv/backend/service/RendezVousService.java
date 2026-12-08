package com.gestionrdv.backend.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import org.springframework.stereotype.Component;

import com.gestionrdv.backend.entity.Client;
import com.gestionrdv.backend.entity.Employe;
import com.gestionrdv.backend.entity.RendezVous;
import com.gestionrdv.backend.entity.Service;
import com.gestionrdv.backend.repository.ClientRepository;
import com.gestionrdv.backend.repository.EmployeRepository;
import com.gestionrdv.backend.repository.RendezVousRepository;
import com.gestionrdv.backend.repository.ServiceRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class RendezVousService {

    private final RendezVousRepository rendezVousRepository;
    private final ClientRepository clientRepository;
    private final EmployeRepository employeRepository;
    private final ServiceRepository serviceRepository;
    private final NotificationService notificationService;

    public List<RendezVous> getAll() {
        return rendezVousRepository.findAll();
    }

    public List<RendezVous> getByClient(Long clientId) {
        return rendezVousRepository.findByClientId(clientId);
    }

    public List<RendezVous> getByEmploye(Long employeId) {
        return rendezVousRepository.findByEmployeId(employeId);
    }

    public RendezVous create(Long clientId, Long employeId, Integer serviceId,
                             LocalDate localDate, LocalTime heureDebut, LocalTime heureFin) {
        Client client = clientRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("Client non trouvé"));
        Employe employe = employeRepository.findById(employeId)
                .orElseThrow(() -> new RuntimeException("Employé non trouvé"));
        Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new RuntimeException("Service non trouvé"));

        RendezVous rdv = new RendezVous();
        rdv.setClient(client);
        rdv.setEmploye(employe);
        rdv.setService(service);
        rdv.setLocalDate(localDate);
        rdv.setDateRdv(LocalDateTime.of(localDate, heureDebut));
        rdv.setHeureDebut(heureDebut);
        rdv.setHeureFin(heureFin);
        rdv.setStatut(RendezVous.Statut.EN_ATTENTE);
        RendezVous saved = rendezVousRepository.save(rdv);

        // Notifications automatiques
        String msgClient = "Votre RDV pour " + service.getNom() +
                " le " + localDate + " à " + heureDebut + " est en attente de confirmation.";
        String msgEmploye = "Nouveau RDV assigné : " + service.getNom() +
                " le " + localDate + " à " + heureDebut +
                " avec le client " + client.getNom() + ".";
        notificationService.notifierClient(client, msgClient);
        notificationService.notifierEmploye(employe, msgEmploye);

        return saved;
    }

    public RendezVous annuler(Integer id) {
        RendezVous rdv = rendezVousRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("RDV non trouvé"));
        rdv.setStatut(RendezVous.Statut.ANNULE);
        RendezVous saved = rendezVousRepository.save(rdv);

        // Notification d'annulation
        String msg = "Votre RDV du " + rdv.getLocalDate() +
                " à " + rdv.getHeureDebut() + " a été annulé.";
        notificationService.notifierClient(rdv.getClient(), msg);
        notificationService.notifierEmploye(rdv.getEmploye(), msg);

        return saved;
    }

    public RendezVous confirmer(Integer id) {
        RendezVous rdv = rendezVousRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("RDV non trouvé"));
        rdv.setStatut(RendezVous.Statut.CONFIRME);
        RendezVous saved = rendezVousRepository.save(rdv);

        // Notification de confirmation
        String msg = "Votre RDV du " + rdv.getLocalDate() +
                " à " + rdv.getHeureDebut() + " est confirmé !";
        notificationService.notifierClient(rdv.getClient(), msg);
        notificationService.notifierEmploye(rdv.getEmploye(), msg);

        return saved;
    }

    public void supprimer(Integer id) {
        rendezVousRepository.deleteById(id);
    }
    public RendezVous getById(Integer id) {
    return rendezVousRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("RDV non trouvé"));
}

public RendezVous sauvegarder(RendezVous rdv) {
    return rendezVousRepository.save(rdv);
}
}