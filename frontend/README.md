# CoWorkTN — frontend (Angular 21)

Application de réservation de salles de coworking : composants standalone, Signals, formulaires réactifs,
`HttpClient`, routage à chargement différé.

## Lancer (deux terminaux ouverts en même temps)

| Terminal | Dossier | Commande | Adresse |
|---|---|---|---|
| 1 | `backend` | `npm run dev` | http://localhost:5000 (Swagger : `/swagger`) |
| 2 | `frontend` | `npm install` (une fois) puis `npm start` | http://localhost:4200 |

(ou double-cliquer sur `demarrer-frontend.bat`)

## Connexion à l'API

L'URL de l'API est définie à **un seul endroit** : `src/environments/environment.ts` et
`environment.development.ts` (`apiUrl: 'http://localhost:5000/api'`). Elle est injectée dans tous les
services grâce au jeton `API_URL` (`src/app/core/config/api.config.ts`).
Si vous changez `PORT` dans `backend/.env`, changez `apiUrl` ici aussi.

Tous les écrans lisent leurs données dans l'API (aucune donnée fictive) :

| Écran | Route | Appels API |
|---|---|---|
| Liste des salles | `/salles` | `GET /api/salles` |
| Détail d'une salle | `/salles/:id` | `GET /api/salles/{id}`, `GET /api/reservations?salleId=` |
| Réserver / modifier | `/salles/:id/reserver`, `/mes-reservations/:id/modifier` | `GET /api/salles/{id}/disponibilites?date=`, `POST` / `PUT /api/reservations` |
| Mes réservations | `/mes-reservations` | `GET /api/reservations?membreId=`, `PATCH /api/reservations/{id}/annuler` |
| Abonnements | `/abonnements` | `GET /api/abonnements`, `PUT /api/membres/{id}/abonnement` |
| Connexion | `/connexion` | `POST /api/auth/login` (jeton JWT conservé dans `localStorage`) |
| Admin : salles, formules, réservations | `/admin/*` | `GET/POST/PUT/DELETE` sur `/api/salles`, `/api/abonnements`, `/api/reservations`, `GET /api/membres` |

Un message d'erreur explicite s'affiche si l'API est injoignable (avec l'adresse tentée).

## Commandes

```powershell
npm start          # serveur de développement, port 4200
npm run build      # build de production (dist/)
npm test           # tests unitaires (Vitest)
```

## Comptes de démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | `admin@coworktn.tn` | `Admin123!` |
| Membre (Pro) | `sarra@example.tn` | `Membre123!` |
| Membre (sans abonnement) | `ahmed@example.tn` | `Membre123!` |

Les routes `/mes-reservations` et `/salles/:id/reserver` exigent une connexion (`authGuard`) ; `/admin/*` exige le rôle
administrateur (`roleGuard`). Le jeton est ajouté à chaque requête par `authInterceptor` ; `errorInterceptor` gère
les erreurs 401, 403 et 5xx de façon centralisée.
