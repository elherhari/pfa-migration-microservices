package com.gestionrdv.backend.dto;

import com.gestionrdv.backend.entity.Service;
import lombok.Data;

@Data
public class ServiceDTO {
    private Integer id;
    private String nom;
    private String description;
    private Integer duree;
    private Double tarif;

    public static ServiceDTO fromEntity(Service s) {
        ServiceDTO dto = new ServiceDTO();
        dto.setId(s.getId());
        dto.setNom(s.getNom());
        dto.setDescription(s.getDescription());
        dto.setDuree(s.getDuree());
        dto.setTarif(s.getTarif());
        return dto;
    }
}