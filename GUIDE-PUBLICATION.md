# Guide de publication — Contribution B (binôme)

Ce guide explique comment publier cette contribution sur **ton propre compte GitHub**, sans mélanger les commits avec la contribution A.

## 1. Préparer le dossier

Le dossier `relais-diaspora-binome/` est autonome : il contient tout le nécessaire (frontend, contrat OpenAPI, collection Bruno, documentation, Dockerfile).

> Astuce : pour que le dépôt final soit propre après fusion, tu peux aussi renommer le dossier en `relais-diaspora` et placer `frontend/` à la racine — la structure interne (`frontend/`, `contracts/`, `docs/`) est déjà celle du projet final.

## 2. Initialiser Git et configurer TON identité

Ouvre un terminal **dans le dossier `relais-diaspora-binome/`** :

```bash
git init -b main

# Configure TON identité GitHub (remplace par tes infos)
git config user.name "TON_PRENOM TON_NOM"
git config user.email "ton.email@exemple.com"
```

Vérifie :

```bash
git config user.name && git config user.email
```

## 3. Premier commit et publication

```bash
git add .
git commit -m "feat(frontend): PWA Relais Diaspora — écrans, chat, appels, paiement"

# Crée le dépôt sur github.com (New repository, ex. "relais-diaspora-frontend")
# PUIS lie et pousse :
git remote add origin https://github.com/TON_COMPTE/relais-diaspora-frontend.git
git push -u origin main
```

> Ne pousse **jamais** ce dépôt depuis le compte de ton binôme A : chaque contribution reste sur son propre compte.

## 4. Commits suivants

Convention utilisée dans le projet :

```
feat(frontend): …     nouvelle fonctionnalité
fix(frontend): …      correction
test(frontend): …     tests (Vitest / Playwright)
docs: …               documentation
```

Exemples :

```bash
git add frontend/src/pages/MissionDetail.tsx
git commit -m "feat(frontend): affichage du code de remise dans MissionDetail"
git push
```

## 5. Intégration finale (fusion avec la contribution A)

Deux options selon les accès GitHub disponibles :

### Option A — Pull Request (recommandée si les deux dépôts sont sur GitHub)

1. Dans le dépôt de la contribution A, ajoute ce dépôt comme remote :

   ```bash
   git remote add binome https://github.com/TON_COMPTE_B/relais-diaspora-frontend.git
   git fetch binome
   ```

2. Crée une branche d'intégration :

   ```bash
   git checkout -b integration/binome
   git merge binome/main --no-edit
   ```

3. Résous les éventuels conflits (essentiellement `README.md`, `docker-compose.yml`, `.github/workflows/ci.yml` — les deux côtés ont ajouté des sections).

4. Pousse et ouvre une PR :

   ```bash
   git push -u origin integration/binome
   gh pr create --title "Intégration contribution frontend" --body "Fusion de la contribution B (frontend PWA)."
   ```

### Option B — Fusion locale contrôlée

Si tu préfères tout faire en local :

```bash
# Dans le dépôt principal (après clone)
git remote add binome /chemin/vers/relais-diaspora-binome   # ou l'URL GitHub
git fetch binome
git checkout -b integration/binome
git merge binome/main
# résoudre les conflits, puis :
git push origin integration/binome
# PR ou merge sur main selon tes droits
```

### Points de vigilance pour la fusion

| Fichier | Conflit probable | Résolution |
|---|---|---|
| `docker-compose.yml` | A a retiré le service frontend | Garder la version A + réajouter le service `frontend` (fourni dans `docker-compose.frontend.yml`) |
| `infra/nginx/default.conf` | A a remplacé `location /` | Restaurer le `proxy_pass http://frontend:80` pour `location /` |
| `.github/workflows/ci.yml` | A a retiré le job frontend | Garder les deux jobs (backend + frontend) |
| `README.md` | Les deux versions décrivent le projet | Fusionner : une seule doc projet avec les deux contributions |

## 6. Rappel des règles

- Les commits de cette contribution sont **uniquement** signés de ton identité.
- Aucun fichier de la contribution A ne doit être modifié dans ce dossier (sauf en cas de besoin documenté dans la PR d'intégration).
- Toute question d'intégration : coordonne-toi avec ton binôme A avant de merger.
