package com.gestionrdv.backend.controller;

import com.gestionrdv.backend.dto.UtilisateurDTO;
import com.gestionrdv.backend.entity.Utilisateur;
import com.gestionrdv.backend.exception.ResourceNotFoundException;
import com.gestionrdv.backend.repository.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/utilisateurs")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class UtilisateurController {

    private final UtilisateurRepository utilisateurRepository;

    @GetMapping
    public List getAll() {
        return utilisateurRepository.findAll()
                .stream()
                .map(UtilisateurDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity getById(@PathVariable Long id) {
        Utilisateur u = utilisateurRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Utilisateur non trouvé avec l'id : " + id));
        return ResponseEntity.ok(UtilisateurDTO.fromEntity(u));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity delete(@PathVariable Long id) {
        if (!utilisateurRepository.existsById(id))
            throw new ResourceNotFoundException("Utilisateur non trouvé avec l'id : " + id);
        utilisateurRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}