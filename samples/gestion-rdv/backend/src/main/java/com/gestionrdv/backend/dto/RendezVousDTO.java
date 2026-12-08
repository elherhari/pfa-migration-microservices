package com.gestionrdv.backend.dto;

import com.gestionrdv.backend.entity.RendezVous;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Data
public class RendezVousDTO {
    private Integer id;
    private Long clientId;
    private String clientNom;
    private Long employeId;
    private String employeNom;
    private Integer serviceId;
    private String serviceNom;
    private Double serviceTarif;
    private LocalDate localDate;
    private LocalDateTime dateRdv;
    private LocalTime heureDebut;
    private LocalTime heureFin;
    private String statut;

    public static RendezVousDTO fromEntity(RendezVous r) {
        RendezVousDTO dto = new RendezVousDTO();
        dto.setId(r.getId());
        dto.setLocalDate(r.getLocalDate());
        dto.setDateRdv(r.getDateRdv());
        dto.setHeureDebut(r.getHeureDebut());
        dto.setHeureFin(r.getHeureFin());
        dto.setStatut(r.getStatut().name());
        if (r.getClient() != null) {
            dto.setClientId(r.getClient().getId());
            dto.setClientNom(r.getClient().getNom());
        }
        if (r.getEmploye() != null) {
            dto.setEmployeId(r.getEmploye().getId());
            dto.setEmployeNom(r.getEmploye().getNom());
        }
        if (r.getService() != null) {
            dto.setServiceId(r.getService().getId());
            dto.setServiceNom(r.getService().getNom());
            dto.setServiceTarif(r.getService().getTarif());
        }
        return dto;
    }
}