# 🗓️ Gestion RDV — Frontend React

Frontend React connecté au backend Spring Boot (port 8081).

## 📁 Architecture des fichiers

```
src/
├── api/
│   ├── axiosConfig.js     ← Instance axios + intercepteur JWT
│   ├── authApi.js         ← login / register
│   ├── rdvApi.js          ← CRUD rendez-vous
│   └── index.js           ← services, employés, users, notifs, dispos, admin
│
├── context/
│   └── AuthContext.js     ← État global auth (user, login, logout)
│
├── components/
│   ├── Sidebar.js         ← Menu latéral (nav selon rôle)
│   └── PrivateRoute.js    ← Protection des routes par rôle
│
├── hooks/
│   └── useToast.js        ← Notifications toast
│
├── pages/
│   ├── LoginPage.js       ← Connexion → backend /api/auth/login
│   ├── RegisterPage.js    ← Inscription → backend /api/auth/register
│   ├── ClientDashboard.js ← Mes RDV + annulation
│   ├── NouveauRDV.js      ← Formulaire RDV (service texte libre)
│   ├── EmployeDashboard.js← Planning + notifications
│   └── AdminDashboard.js  ← Stats, RDV, users, services, employés
│
├── App.js                 ← Routes protégées
├── index.js               ← Point d'entrée
└── index.css              ← Tous les styles
```

## 🚀 Installation

```bash
# 1. Installer les dépendances
npm install

# 2. Lancer le frontend
npm start
# → http://localhost:3000
```

## 🔑 Comptes de test (base de données)

| Rôle    | Email                     | Mot de passe |
|---------|---------------------------|--------------|
| Admin   | admin@gestionrdv.com      | admin123     |
| Employé | sarah@gestionrdv.com      | employe123   |
| Employé | mohamed@gestionrdv.com    | employe123   |
| Client  | fatima@gmail.com          | 123456       |
| Client  | karim@gmail.com           | 123456       |

## 🔗 Endpoints backend utilisés

```
POST   /api/auth/login
POST   /api/auth/register
GET    /api/rendezvous
GET    /api/rendezvous/client/:id
GET    /api/rendezvous/employe/:id
POST   /api/rendezvous
PUT    /api/rendezvous/:id/annuler
PUT    /api/rendezvous/:id/confirmer
DELETE /api/rendezvous/:id
GET    /api/services
POST   /api/services
PUT    /api/services/:id
DELETE /api/services/:id
GET    /api/employes
POST   /api/employes
DELETE /api/employes/:id
GET    /api/utilisateurs
DELETE /api/utilisateurs/:id
GET    /api/notifications/employe/:id
PUT    /api/notifications/:id/lire
GET    /api/admin/stats
```

## ✅ Modifications apportées

- ✅ Service = champ texte libre dans NouveauRDV (plus de liste déroulante)
- ✅ Login : suppression des boutons "Voir Employé/Admin" et comptes démo
- ✅ Sidebar : suppression de "Register" et du switcher démo
- ✅ Sidebar : déconnexion réelle (logout JWT)
- ✅ Dashboard Employé : onglet Planning + onglet Notifications
- ✅ Dashboard Admin : 5 onglets + gestion des employés
- ✅ PrivateRoute : protection des routes par rôle JWT
- ✅ AuthContext : état global, token JWT dans les headers
- ✅ Toutes les pages connectées au vrai backend (plus de demoData)
