package com.gestionrdv.backend.controller;

import com.gestionrdv.backend.entity.Client;
import com.gestionrdv.backend.entity.Utilisateur;
import com.gestionrdv.backend.repository.ClientRepository;
import com.gestionrdv.backend.repository.UtilisateurRepository;
import com.gestionrdv.backend.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AuthController {

    private final UtilisateurRepository utilisateurRepository;
    private final ClientRepository clientRepository;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder passwordEncoder;

    private String str(Map body, String key) {
        Object val = body.get(key);
        return val != null ? val.toString() : "";
    }

    @PostMapping("/register")
    public ResponseEntity register(@RequestBody Map body) {
        String email = str(body, "email");

        if (utilisateurRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Email déjà utilisé"));
        }

        Client client = new Client();
        client.setNom(str(body, "nom"));
        client.setEmail(email);
        client.setMotDePasse(passwordEncoder.encode(str(body, "motDePasse")));
        client.setRole(Utilisateur.Role.CLIENT);
        client.setTelephone(str(body, "telephone"));
        clientRepository.save(client);

        String token = jwtUtil.generateToken(email, "CLIENT");
        return ResponseEntity.ok(Map.of(
                "token", token,
                "role", "CLIENT",
                "nom", client.getNom()
        ));
    }

    @PostMapping("/login")
    public ResponseEntity login(@RequestBody Map body) {
        String email = str(body, "email");
        String motDePasse = str(body, "motDePasse");

        Utilisateur user = utilisateurRepository.findByEmail(email).orElse(null);

        if (user == null || !passwordEncoder.matches(motDePasse, user.getMotDePasse())) {
            return ResponseEntity.status(401)
                    .body(Map.of("error", "Email ou mot de passe incorrect"));
        }

        String token = jwtUtil.generateToken(email, user.getRole().name());
        return ResponseEntity.ok(Map.of(
                "token", token,
                "role", user.getRole().name(),
                "nom", user.getNom(),
                "id", user.getId()
        ));
    }
}
