package com.gestionrdv.backend.dto;

import com.gestionrdv.backend.entity.Utilisateur;
import lombok.Data;

@Data
public class UtilisateurDTO {
    private Long id;
    private String nom;
    private String email;
    private String role;
    private String telephone;
    private String specialite;

    public static UtilisateurDTO fromEntity(Utilisateur u) {
        UtilisateurDTO dto = new UtilisateurDTO();
        dto.setId(u.getId());
        dto.setNom(u.getNom());
        dto.setEmail(u.getEmail());
        dto.setRole(u.getRole().name());
        return dto;
    }
}