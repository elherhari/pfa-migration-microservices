package com.gestionrdv.backend.controller;

import com.gestionrdv.backend.dto.DisponibiliteDTO;
import com.gestionrdv.backend.entity.Disponibilite;
import com.gestionrdv.backend.entity.Employe;
import com.gestionrdv.backend.exception.ResourceNotFoundException;
import com.gestionrdv.backend.repository.DisponibiliteRepository;
import com.gestionrdv.backend.repository.EmployeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/disponibilites")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class DisponibiliteController {

    private final DisponibiliteRepository disponibiliteRepository;
    private final EmployeRepository employeRepository;

    // Toutes les disponibilités
    @GetMapping
    public List getAll() {
        return disponibiliteRepository.findAll()
                .stream()
                .map(DisponibiliteDTO::fromEntity)
                .collect(Collectors.toList());
    }

    // Disponibilités d'un employé spécifique
    @GetMapping("/employe/{employeId}")
    public List getByEmploye(@PathVariable Long employeId) {
        return disponibiliteRepository.findByEmployeId(employeId)
                .stream()
                .map(DisponibiliteDTO::fromEntity)
                .collect(Collectors.toList());
    }

    // Créneaux libres uniquement
    @GetMapping("/libres")
    public List getLibres() {
        return disponibiliteRepository
                .findByType(Disponibilite.TypeDisponibilite.DISPONIBLE)
                .stream()
                .map(DisponibiliteDTO::fromEntity)
                .collect(Collectors.toList());
    }

    // Créer une disponibilité pour un employé
    @PostMapping
    public ResponseEntity create(@RequestBody Map body) {
        Long employeId = Long.parseLong(body.get("employeId").toString());
        Employe employe = employeRepository.findById(employeId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Employé non trouvé avec l'id : " + employeId));

        Disponibilite dispo = new Disponibilite();
        dispo.setEmploye(employe);
        dispo.setJour(body.get("jour").toString());
        dispo.setHeureDebut(LocalTime.parse(body.get("heureDebut").toString()));
        dispo.setHeureFin(LocalTime.parse(body.get("heureFin").toString()));
        dispo.setType(Disponibilite.TypeDisponibilite.valueOf(
                body.getOrDefault("type", "DISPONIBLE").toString()));

        return ResponseEntity.ok(
                DisponibiliteDTO.fromEntity(disponibiliteRepository.save(dispo)));
    }

    // Modifier le type d'une disponibilité (DISPONIBLE/OCCUPE/CONGE)
    @PutMapping("/{id}")
    public ResponseEntity update(
            @PathVariable Integer id,
            @RequestBody Map body) {
        Disponibilite dispo = disponibiliteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Disponibilité non trouvée avec l'id : " + id));
        if (body.containsKey("type"))
            dispo.setType(Disponibilite.TypeDisponibilite.valueOf(
                    body.get("type").toString()));
        if (body.containsKey("heureDebut"))
            dispo.setHeureDebut(LocalTime.parse(body.get("heureDebut").toString()));
        if (body.containsKey("heureFin"))
            dispo.setHeureFin(LocalTime.parse(body.get("heureFin").toString()));
        return ResponseEntity.ok(
                DisponibiliteDTO.fromEntity(disponibiliteRepository.save(dispo)));
    }

    // Supprimer une disponibilité
    @DeleteMapping("/{id}")
    public ResponseEntity delete(@PathVariable Integer id) {
        if (!disponibiliteRepository.existsById(id))
            throw new ResourceNotFoundException(
                    "Disponibilité non trouvée avec l'id : " + id);
        disponibiliteRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}