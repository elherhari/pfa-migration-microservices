package com.gestionrdv.backend.controller;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.gestionrdv.backend.entity.Administrateur;
import com.gestionrdv.backend.entity.Employe;
import com.gestionrdv.backend.entity.RendezVous;
import com.gestionrdv.backend.entity.Utilisateur;
import com.gestionrdv.backend.exception.ResourceNotFoundException;
import com.gestionrdv.backend.repository.AdministrateurRepository;
import com.gestionrdv.backend.repository.ClientRepository;
import com.gestionrdv.backend.repository.EmployeRepository;
import com.gestionrdv.backend.repository.NotificationRepository;
import com.gestionrdv.backend.repository.RendezVousRepository;
import com.gestionrdv.backend.repository.ServiceRepository;
import com.gestionrdv.backend.repository.UtilisateurRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AdminController {

    private final UtilisateurRepository utilisateurRepository;
    private final RendezVousRepository rendezVousRepository;
    private final ServiceRepository serviceRepository;
    private final EmployeRepository employeRepository;
    private final ClientRepository clientRepository;
    private final NotificationRepository notificationRepository;
    private final AdministrateurRepository administrateurRepository;
    private final PasswordEncoder passwordEncoder;

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getStats() {
        long totalUtilisateurs  = utilisateurRepository.count();
        long totalClients       = clientRepository.count();
        long totalEmployes      = employeRepository.count();
        long totalRdv           = rendezVousRepository.count();
        long totalServices      = serviceRepository.count();
        long totalNotifications = notificationRepository.count();

        long rdvConfirmes = rendezVousRepository.findAll().stream()
                .filter(r -> r.getStatut() == RendezVous.Statut.CONFIRME).count();
        long rdvAnnules = rendezVousRepository.findAll().stream()
                .filter(r -> r.getStatut() == RendezVous.Statut.ANNULE).count();
        long rdvEnAttente = rendezVousRepository.findAll().stream()
                .filter(r -> r.getStatut() == RendezVous.Statut.EN_ATTENTE).count();

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalUtilisateurs",  totalUtilisateurs);
        stats.put("totalClients",       totalClients);
        stats.put("totalEmployes",      totalEmployes);
        stats.put("totalRdv",           totalRdv);
        stats.put("rdvConfirmes",       rdvConfirmes);
        stats.put("rdvAnnules",         rdvAnnules);
        stats.put("rdvEnAttente",       rdvEnAttente);
        stats.put("totalServices",      totalServices);
        stats.put("totalNotifications", totalNotifications);

        return ResponseEntity.ok(stats);
    }

    @PutMapping("/rendezvous/{id}/confirmer")
    public ResponseEntity<?> confirmerRdv(@PathVariable Integer id) {
        RendezVous rdv = rendezVousRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("RDV non trouvé : " + id));
        rdv.setStatut(RendezVous.Statut.CONFIRME);
        rendezVousRepository.save(rdv);
        return ResponseEntity.ok(Map.of("message", "RDV confirmé avec succès"));
    }

    @PutMapping("/rendezvous/{id}/annuler")
    public ResponseEntity<?> annulerRdv(@PathVariable Integer id) {
        RendezVous rdv = rendezVousRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("RDV non trouvé : " + id));
        rdv.setStatut(RendezVous.Statut.ANNULE);
        rendezVousRepository.save(rdv);
        return ResponseEntity.ok(Map.of("message", "RDV annulé avec succès"));
    }

    @PostMapping("/creer-employe")
    public ResponseEntity<?> creerEmploye(@RequestBody Map<String, Object> body) {
        String email = body.get("email").toString();
        if (utilisateurRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email déjà utilisé"));
        }
        Employe employe = new Employe();
        employe.setNom(body.get("nom").toString());
        employe.setEmail(email);
        employe.setMotDePasse(passwordEncoder.encode(body.get("motDePasse").toString()));
        employe.setRole(Utilisateur.Role.EMPLOYE);
        employe.setSpecialite(body.getOrDefault("specialite", "").toString());
        Employe saved = employeRepository.save(employe);
        Map<String, Object> result = new HashMap<>();
        result.put("id", saved.getId());
        result.put("nom", saved.getNom());
        result.put("email", saved.getEmail());
        result.put("role", saved.getRole());
        result.put("specialite", saved.getSpecialite());
        return ResponseEntity.ok(result);
    }

    // ← CORRIGÉ : utilise Administrateur directement (JOINED inheritance)
    @PostMapping("/creer-admin")
    public ResponseEntity<?> creerAdmin(@RequestBody Map<String, Object> body) {
        String email = body.get("email").toString();
        if (utilisateurRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email déjà utilisé"));
        }
        // Crée directement un Administrateur (qui hérite de Utilisateur)
        Administrateur admin = new Administrateur();
        admin.setNom(body.get("nom").toString());
        admin.setEmail(email);
        admin.setMotDePasse(passwordEncoder.encode(body.get("motDePasse").toString()));
        admin.setRole(Utilisateur.Role.ADMIN);
        Administrateur saved = administrateurRepository.save(admin);

        Map<String, Object> result = new HashMap<>();
        result.put("id", saved.getId());
        result.put("nom", saved.getNom());
        result.put("email", saved.getEmail());
        result.put("role", "ADMIN");
        return ResponseEntity.ok(result);
    }
}