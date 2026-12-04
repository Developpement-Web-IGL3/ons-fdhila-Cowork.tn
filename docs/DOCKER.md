# Docker

Le projet utilise Docker Compose pour lancer l'ensemble des services.

| Fichier | Rôle |
|---|---|
| `docker-compose.yml` | Définit les services (frontend, backend, base de données) |
| `.dockerignore` | Exclut les fichiers inutiles du contexte de build |
| `.env.example` | Modèle des variables d'environnement à copier en `.env` |

## Lancement
```bash
docker compose up --build
```

## Vérification du déploiement
- Windows : `./verifier-deploiement.ps1`
- Linux / macOS : `./verifier-deploiement.sh`
