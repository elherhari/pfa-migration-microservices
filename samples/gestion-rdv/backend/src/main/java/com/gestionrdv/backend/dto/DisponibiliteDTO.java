package com.gestionrdv.backend.dto;

import com.gestionrdv.backend.entity.Disponibilite;
import lombok.Data;
import java.time.LocalTime;

@Data
public class DisponibiliteDTO {
    private Integer id;
    private Long employeId;
    private String employeNom;
    private String jour;
    private LocalTime heureDebut;
    private LocalTime heureFin;
    private String type;

    public static DisponibiliteDTO fromEntity(Disponibilite d) {
        DisponibiliteDTO dto = new DisponibiliteDTO();
        dto.setId(d.getId());
        dto.setEmployeId(d.getEmploye().getId());
        dto.setEmployeNom(d.getEmploye().getNom());
        dto.setJour(d.getJour());
        dto.setHeureDebut(d.getHeureDebut());
        dto.setHeureFin(d.getHeureFin());
        dto.setType(d.getType().name());
        return dto;
    }
}