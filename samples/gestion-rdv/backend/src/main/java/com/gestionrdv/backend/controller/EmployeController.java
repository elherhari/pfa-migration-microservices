package com.gestionrdv.backend.controller;

import com.gestionrdv.backend.dto.RendezVousDTO;
import com.gestionrdv.backend.dto.UtilisateurDTO;
import com.gestionrdv.backend.entity.Employe;
import com.gestionrdv.backend.exception.ResourceNotFoundException;
import com.gestionrdv.backend.repository.EmployeRepository;
import com.gestionrdv.backend.repository.RendezVousRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/employes")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class EmployeController {

    private final EmployeRepository employeRepository;
    private final RendezVousRepository rendezVousRepository;

    // Liste de tous les employés
    @GetMapping
    public List getAll() {
        return employeRepository.findAll()
                .stream()
                .map(e -> {
                    UtilisateurDTO dto = UtilisateurDTO.fromEntity(e);
                    dto.setSpecialite(e.getSpecialite());
                    return dto;
                })
                .collect(Collectors.toList());
    }

    // Détail d'un employé
    @GetMapping("/{id}")
    public ResponseEntity getById(@PathVariable Long id) {
        Employe employe = employeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Employé non trouvé avec l'id : " + id));
        UtilisateurDTO dto = UtilisateurDTO.fromEntity(employe);
        dto.setSpecialite(employe.getSpecialite());
        return ResponseEntity.ok(dto);
    }

    // Planning de l'employé — ses rendez-vous
    @GetMapping("/{id}/planning")
    public List getPlanning(@PathVariable Long id) {
        if (!employeRepository.existsById(id))
            throw new ResourceNotFoundException("Employé non trouvé avec l'id : " + id);
        return rendezVousRepository.findByEmployeId(id)
                .stream()
                .map(RendezVousDTO::fromEntity)
                .collect(Collectors.toList());
    }

    // Créer un compte employé (par l'admin)
    @PostMapping
    public ResponseEntity create(@RequestBody java.util.Map body) {
        Employe employe = new Employe();
        employe.setNom(body.get("nom").toString());
        employe.setEmail(body.get("email").toString());
        employe.setMotDePasse(
                new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder()
                        .encode(body.get("motDePasse").toString()));
        employe.setRole(com.gestionrdv.backend.entity.Utilisateur.Role.EMPLOYE);
        employe.setSpecialite(body.getOrDefault("specialite", "").toString());
        Employe saved = employeRepository.save(employe);
        UtilisateurDTO dto = UtilisateurDTO.fromEntity(saved);
        dto.setSpecialite(saved.getSpecialite());
        return ResponseEntity.ok(dto);
    }

    // Supprimer un employé
    @DeleteMapping("/{id}")
    public ResponseEntity delete(@PathVariable Long id) {
        if (!employeRepository.existsById(id))
            throw new ResourceNotFoundException("Employé non trouvé avec l'id : " + id);
        employeRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}