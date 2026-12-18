# Contribution B — Frontend PWA « Relais Diaspora »

Ce dossier contient **uniquement** la contribution frontend du projet : la PWA React, ses tests et les éléments nécessaires à son exécution autonome.

> Le backend Laravel, l'infrastructure Docker/WAF et le simulateur PSP sont dans le dépôt principal (contribution A). Ce dossier est conçu pour être cloné et publié **depuis le compte GitHub de la binôme**, puis fusionné avec la contribution A (voir `GUIDE-PUBLICATION.md`).

## Contenu

```
frontend/                  PWA React 19 + TypeScript + Vite + Tailwind + PWA
  src/pages/               Login, Register, Demands, NewDemand, DemandDetail,
                           Missions, MissionDetail, Admin, Home
  src/components/          Layout, CallButton (LiveKit)
  src/lib/                 api.ts (client REST), echo.ts (Reverb), session.ts
contracts/
  openapi.yaml             Contrat d'API /api/v1 (source de vérité frontend↔backend)
  bruno/                   Collection Bruno pour tester l'API
docs/
  rapport-relais-diaspora.pptx   Rapport de projet (commun)
docker-compose.frontend.yml      Service frontend seul (optionnel)
.env.example               Variables Vite
```

## Prérequis

- Node.js 20+ (recommandé : 24)
- npm
- Une API « Relais Diaspora » accessible (contribution A lancée en local ou URL fournie)

## Installation

```bash
cd frontend
npm ci
cp .env.example .env   # adapter VITE_API_URL si besoin
```

## Tests

```bash
npm run test        # Vitest + Testing Library
npm run test:e2e    # Playwright (API mockée, navigateur Pixel 7)
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint
npm run build       # build de production + service worker PWA
```

`npm run test:e2e` démarre automatiquement `npm run dev` (Vite) et installe le navigateur au premier usage :

```bash
npx playwright install chromium   # une seule fois
```

## Lancement (développement)

```bash
npm run dev   # http://localhost:5173
```

Variables d'environnement (`frontend/.env`) :

| Variable | Rôle | Exemple local |
|---|---|---|
| `VITE_API_URL` | Base de l'API | `/api/v1` (via proxy Nginx) ou `http://localhost:8000/api/v1` |
| `VITE_REVERB_APP_KEY` | Clé publique Reverb | `local-key` |
| `VITE_REVERB_HOST` / `PORT` / `SCHEME` | Endpoint WebSocket | `localhost` / `80` / `http` |

> En dev sans Docker, démarrez l'API Laravel (`php artisan serve`) et configurez `VITE_API_URL=http://localhost:8000/api/v1`.

## Lancement (Docker, depuis le dépôt principal)

Une fois les deux contributions fusionnées, le `docker-compose.yml` racine du projet principal construit déjà ce frontend. Le fichier `docker-compose.frontend.yml` fourni ici permet aussi de lancer **uniquement** le frontend contre une API déjà exposée :

```bash
docker compose -f docker-compose.frontend.yml up --build
```

## Fonctionnalités couvertes

- Authentification (e-mail + OTP), inscription, session persistante
- Publication et suivi des 4 types de demandes (course, service, maison, chantier)
- Offres reçues, acceptation, mission avec étapes et preuves
- Chat temps réel (Reverb) avec avertissement anti-coordonnées
- Appel audio LiveKit (jeton court, pseudonymes)
- Paiement : code de remise, double confirmation, litige, jalons de paiement (F16, construction)
- Back-office : alertes de détection, litiges
- Tests E2E Playwright : auth, demandes, mission/chat/paiement (API mockée)
- PWA installable, cache hors-ligne (vite-plugin-pwa / Workbox)
