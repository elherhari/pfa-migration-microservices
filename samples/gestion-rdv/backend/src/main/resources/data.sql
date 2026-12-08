-- Désactiver les FK temporairement pour le nettoyage
SET FOREIGN_KEY_CHECKS = 0;

DELETE FROM notification;
DELETE FROM rendez_vous;
DELETE FROM disponibilite;
DELETE FROM service;
DELETE FROM administrateur;
DELETE FROM client;
DELETE FROM employe;
DELETE FROM utilisateur;

SET FOREIGN_KEY_CHECKS = 1;

-- Administrateur (mot de passe : admin123)
INSERT INTO utilisateur (id, nom, email, mot_de_passe, role) VALUES
    (1, 'Admin Système', 'admin@gestionrdv.com',
     '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LPVyFm58374', 'ADMIN');
INSERT INTO administrateur (id) VALUES (1);

-- Employés (mot de passe : employe123)
INSERT INTO utilisateur (id, nom, email, mot_de_passe, role) VALUES
                                                                 (2, 'Sarah Martin', 'sarah@gestionrdv.com',
                                                                  '$2a$10$8K1p/a0dL1LXMIgoEDFrwOeDiOoWMHPUJ5JEsXCaVTICfcY1dqCK2', 'EMPLOYE'),
                                                                 (3, 'Mohamed Ali', 'mohamed@gestionrdv.com',
                                                                  '$2a$10$8K1p/a0dL1LXMIgoEDFrwOeDiOoWMHPUJ5JEsXCaVTICfcY1dqCK2', 'EMPLOYE');
INSERT INTO employe (id, specialite) VALUES
                                         (2, 'Coiffure et soins capillaires'),
                                         (3, 'Massage et bien-être');

-- Clients (mot de passe : 123456)
INSERT INTO utilisateur (id, nom, email, mot_de_passe, role) VALUES
                                                                 (4, 'Fatima Zahra', 'fatima@gmail.com',
                                                                  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC.CVS9jVbZF9Kzud4Gy', 'CLIENT'),
                                                                 (5, 'Karim Benali', 'karim@gmail.com',
                                                                  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC.CVS9jVbZF9Kzud4Gy', 'CLIENT');
INSERT INTO client (id, telephone, preferences) VALUES
                                                    (4, '0612345678', 'Préfère les matinées'),
                                                    (5, '0698765432', 'Disponible le week-end');

-- Services
INSERT INTO service (id, nom, description, duree, tarif) VALUES
                                                             (1, 'Coupe femme', 'Coupe et brushing pour femme', 60, 35.0),
                                                             (2, 'Coupe homme', 'Coupe classique pour homme', 30, 20.0),
                                                             (3, 'Massage relaxant', 'Massage corps complet 60 minutes', 60, 55.0),
                                                             (4, 'Soin visage', 'Nettoyage et hydratation du visage', 45, 40.0),
                                                             (5, 'Coloration', 'Coloration complète avec soin', 120, 65.0);

-- Disponibilités
INSERT INTO disponibilite (id, employe_id, jour, heure_debut, heure_fin, type) VALUES
                                                                                   (1, 2, 'LUNDI',    '09:00:00', '10:00:00', 'DISPONIBLE'),
                                                                                   (2, 2, 'LUNDI',    '10:00:00', '11:00:00', 'DISPONIBLE'),
                                                                                   (3, 2, 'MARDI',    '09:00:00', '10:00:00', 'DISPONIBLE'),
                                                                                   (4, 3, 'LUNDI',    '14:00:00', '15:00:00', 'DISPONIBLE'),
                                                                                   (5, 3, 'MERCREDI', '10:00:00', '11:00:00', 'DISPONIBLE'),
                                                                                   (6, 3, 'JEUDI',    '11:00:00', '12:00:00', 'DISPONIBLE');

-- Rendez-vous exemples
INSERT INTO rendez_vous
(id, client_id, employe_id, service_id, date_rdv, local_date, heure_debut, heure_fin, statut)
VALUES
    (1, 4, 2, 1, '2026-05-05 09:00:00', '2026-05-05', '09:00:00', '10:00:00', 'CONFIRME'),
    (2, 5, 3, 3, '2026-05-06 14:00:00', '2026-05-06', '14:00:00', '15:00:00', 'EN_ATTENTE');

-- Notifications exemples
INSERT INTO notification
(id, client_id, employe_id, rdv_id, type, date_envoi, statut, message)
VALUES
    (1, 4, NULL, 1, 'RDV', '2026-04-24 10:00:00', 'ENVOYE',
     'Votre RDV pour Coupe femme le 2026-05-05 à 09:00 est confirmé !'),
    (2, NULL, 2, 1, 'RDV', '2026-04-24 10:00:00', 'ENVOYE',
     'Nouveau RDV : Coupe femme le 2026-05-05 à 09:00 avec Fatima Zahra.');