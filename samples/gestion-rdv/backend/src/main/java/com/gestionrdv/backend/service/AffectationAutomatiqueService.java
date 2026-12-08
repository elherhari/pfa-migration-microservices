package com.gestionrdv.backend.service;

import com.gestionrdv.backend.dto.RendezVousDTO;
import com.gestionrdv.backend.entity.*;
import com.gestionrdv.backend.exception.ResourceNotFoundException;
import com.gestionrdv.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AffectationAutomatiqueService {

    private final DisponibiliteRepository disponibiliteRepository;
    private final RendezVousRepository rendezVousRepository;
    private final ClientRepository clientRepository;
    private final ServiceRepository serviceRepository;

    public RendezVousDTO affecter(Long clientId, Integer serviceId, LocalDate dateSouhaitee) {

        // 1. Vérifier que le client existe
        Client client = clientRepository.findById(clientId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Client non trouvé avec l'id : " + clientId));

        // 2. Vérifier que le service existe
        com.gestionrdv.backend.entity.Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Service non trouvé avec l'id : " + serviceId));

        // 3. Récupérer tous les créneaux DISPONIBLES
        List<Disponibilite> dispos = disponibiliteRepository
                .findByType(Disponibilite.TypeDisponibilite.DISPONIBLE);

        if (dispos.isEmpty())
            throw new IllegalArgumentException(
                    "Aucun créneau disponible pour la date demandée");

        // 4. Sélectionner le créneau optimal
        // Critère : l'employé qui a le moins de RDV ce jour-là
        Disponibilite meilleurCreneau = dispos.stream()
                .min((d1, d2) -> {
                    long rdvD1 = rendezVousRepository
                            .findByEmployeId(d1.getEmploye().getId()).stream()
                            .filter(r -> r.getLocalDate().equals(dateSouhaitee))
                            .count();
                    long rdvD2 = rendezVousRepository
                            .findByEmployeId(d2.getEmploye().getId()).stream()
                            .filter(r -> r.getLocalDate().equals(dateSouhaitee))
                            .count();
                    return Long.compare(rdvD1, rdvD2);
                })
                .orElseThrow(() -> new IllegalArgumentException(
                        "Impossible de trouver un créneau optimal"));

        // 5. Créer le RDV automatiquement
        RendezVous rdv = new RendezVous();
        rdv.setClient(client);
        rdv.setEmploye(meilleurCreneau.getEmploye());
        rdv.setService(service);
        rdv.setLocalDate(dateSouhaitee);
        rdv.setDateRdv(LocalDateTime.of(dateSouhaitee, meilleurCreneau.getHeureDebut()));
        rdv.setHeureDebut(meilleurCreneau.getHeureDebut());
        rdv.setHeureFin(meilleurCreneau.getHeureFin());
        rdv.setStatut(RendezVous.Statut.CONFIRME);

        // 6. Marquer le créneau comme occupé
        meilleurCreneau.setType(Disponibilite.TypeDisponibilite.OCCUPE);
        disponibiliteRepository.save(meilleurCreneau);

        return RendezVousDTO.fromEntity(rendezVousRepository.save(rdv));
    }
}