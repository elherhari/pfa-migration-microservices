# Plateforme de migration monolithe vers microservices

PFA : analyse d'un projet Spring Boot, construction du graphe de dépendances, clustering, calcul d'un score de qualité et génération de microservices.

## Prérequis

- JDK 17
- Node.js et npm
- Docker Desktop
- Git

## Lancement du projet

1. Copier `.env.example` vers `.env`.
2. Démarrer PostgreSQL :

   ```bash
   docker compose up -d
   ```

   PostgreSQL est accessible sur le port `5433`.

3. Démarrer le backend :

   ```bash
   cd backend
   mvnw.cmd spring-boot:run
   ```

   Backend : `http://localhost:8090`

4. Dans un autre terminal, démarrer le frontend :

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Frontend : `http://localhost:5173`

## Vérification

Ouvrir `http://localhost:5173`.

La page doit afficher :

**État du backend : UP**

Documentation Swagger : `http://localhost:8090/swagger-ui/index.html`

## Structure du projet

- `backend/` : API Spring Boot (upload, analysis, graph, clustering, metrics, generation).
- `frontend/` : interface React + Vite.
- `samples/` : projets de test.
- `docs/` : cahier des charges et documentation du projet.

## Conventions Git

- `main` doit rester stable et fonctionnelle.
- Créer une branche par fonctionnalité.
- Utiliser des commits courts et explicites :
  - `feat: ...`
  - `fix: ...`
  - `chore: ...`