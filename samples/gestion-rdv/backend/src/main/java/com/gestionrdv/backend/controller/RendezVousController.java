package com.gestionrdv.backend.controller;

import com.gestionrdv.backend.dto.RendezVousDTO;
import com.gestionrdv.backend.dto.RendezVousRequest;
import com.gestionrdv.backend.entity.RendezVous;
import com.gestionrdv.backend.service.RendezVousService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.stream.Collectors;
import com.gestionrdv.backend.service.AffectationAutomatiqueService;
import org.springframework.beans.factory.annotation.Autowired;

@RestController
@RequestMapping("/api/rendezvous")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class RendezVousController {

    private final RendezVousService rendezVousService;

    @GetMapping
    public List getAll() {
        return rendezVousService.getAll()
                .stream()
                .map(RendezVousDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @GetMapping("/client/{clientId}")
    public List getByClient(@PathVariable Long clientId) {
        return rendezVousService.getByClient(clientId)
                .stream()
                .map(RendezVousDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @GetMapping("/employe/{employeId}")
    public List getByEmploye(@PathVariable Long employeId) {
        return rendezVousService.getByEmploye(employeId)
                .stream()
                .map(RendezVousDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @PostMapping
    public ResponseEntity create(@RequestBody RendezVousRequest req) {
        RendezVous rdv = rendezVousService.create(
                req.getClientId(),
                req.getEmployeId(),
                req.getServiceId(),
                req.getLocalDate(),
                req.getHeureDebut(),
                req.getHeureFin()
        );
        return ResponseEntity.ok(RendezVousDTO.fromEntity(rdv));
    }

    @PutMapping("/{id}/annuler")
    public ResponseEntity annuler(@PathVariable Integer id) {
        return ResponseEntity.ok(
                RendezVousDTO.fromEntity(rendezVousService.annuler(id)));
    }

    @PutMapping("/{id}/confirmer")
    public ResponseEntity confirmer(@PathVariable Integer id) {
        return ResponseEntity.ok(
                RendezVousDTO.fromEntity(rendezVousService.confirmer(id)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity delete(@PathVariable Integer id) {
        rendezVousService.supprimer(id);
        return ResponseEntity.noContent().build();
    }
    @Autowired
    private AffectationAutomatiqueService affectationService;

    @PostMapping("/auto")
    public ResponseEntity<RendezVousDTO> affectationAuto(@RequestBody RendezVousRequest req) {
        return ResponseEntity.ok(affectationService.affecter(
                req.getClientId(),
                req.getServiceId(),
                req.getLocalDate()
        ));
    }
    @PutMapping("/{id}")
public ResponseEntity<?> modifier(@PathVariable Integer id, @RequestBody RendezVousRequest req) {
    RendezVous rdv = rendezVousService.getById(id);
    rdv.setLocalDate(req.getLocalDate());
    rdv.setDateRdv(java.time.LocalDateTime.of(req.getLocalDate(), req.getHeureDebut()));
    rdv.setHeureDebut(req.getHeureDebut());
    rdv.setHeureFin(req.getHeureFin());
    return ResponseEntity.ok(com.gestionrdv.backend.dto.RendezVousDTO.fromEntity(
        rendezVousService.sauvegarder(rdv)));
}
}