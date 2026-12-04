# CoWorkTN — Réservation de salles de coworking

> **Auteur :** Ons Fdhila  ·  **Projet Déveleoppment Web ANGULAR***  ·  **Année :** 2026-2027
> **Dépôt :** `ons-fdhila-reservation-salles`

Application web de réservation de salles de coworking en Tunisie : les membres consultent 50 salles issues d'**espaces de coworking réels** (Grand Tunis, Sousse, Sfax, Monastir),
vérifient les disponibilités, réservent un créneau (le prix tient compte de leur abonnement) et gèrent leurs
réservations ; l'administrateur gère les salles, les formules d'abonnement et toutes les réservations.

## Technologies

| Partie | Technologies |
|---|---|
| Frontend | Angular 21 (composants standalone, Signals, formulaires réactifs, `HttpClient`, routage à chargement différé, guards, interceptors, directive personnalisée `appReveal`) · polices Newsreader et Inter auto-hébergées |
| Backend | Node.js 22, Express 5, SQLite (`better-sqlite3`), JWT, documentation Swagger UI |
| Déploiement | Docker et Docker Compose (Nginx pour servir le frontend) |
| Tests | `node:test` (backend), Vitest (frontend) |

## Structure du dépôt

```
nom-prenom-reservation-salles/
├── README.md                 ← ce fichier
├── docker-compose.yml        ← lance API + frontend ensemble
├── .env.example              ← modèle de configuration
├── frontend/                 ← application Angular + Dockerfile + nginx.conf
├── backend/                  ← API REST Express/SQLite + Dockerfile
├── docs/                     ← architecture, API, guide utilisateur, Docker
├── rapport/                  ← rapport du projet
└── presentation/             ← plan et support de soutenance
```

## Lancer le projet

### Option A : avec Docker (recommandé, une seule commande)

Prérequis : [Docker Desktop](https://www.docker.com/products/docker-desktop) démarré.

```bash
docker compose up --build
```

| Service | Adresse |
|---|---|
| Application | http://localhost:4200 |
| API | http://localhost:5000 |
| Swagger UI | http://localhost:5000/swagger |

Arrêter : `docker compose down` · Arrêter et effacer la base : `docker compose down -v`.
Le premier build peut durer plusieurs minutes (téléchargement des dépendances).

### Option B : sans Docker (développement)

Prérequis : Node.js 22 ou plus. Deux terminaux :

```bash
# Terminal 1 : API
cd backend
npm install
npm run dev

# Terminal 2 : frontend
cd frontend
npm install
npm start
```

Puis ouvrir http://localhost:4200.

## Salles réelles et tarifs

Chaque salle porte : espace de coworking, zone, ville, quartier, adresse, courte description, coordonnées, image propre et
origine du tarif (**réel** ou **estimé**). Voir [docs/DONNEES-SALLES.md](docs/DONNEES-SALLES.md).
Une base créée avec l'ancienne version est **migrée automatiquement** (mêmes id, réservations conservées). Pour repartir de zéro : `docker compose down -v`.
Le dossier `tools/generer-donnees-salles/` régénère les 50 illustrations (`node images.js <dossier>`).

## Démonstration de l'application

Cette partie présente les principales pages de CoWorkTN et leur utilisation.

### 1. Liste des salles

![Liste des salles](docs/demo-01-liste-salles.png)

Page d'accueil : elle affiche les 50 salles de coworking issues d'espaces réels (Grand Tunis, Sousse, Sfax, Monastir).

- **Filtrer** par zone (puces Grand Tunis, Sousse, Sfax, Monastir), par type de salle et par capacité minimale.
- **Rechercher** par nom, quartier ou espace.
- **Trier** par prix croissant ou décroissant, ou par capacité.
- **Agir** : « Détails » ouvre la fiche de la salle, « Réserver » mène au formulaire.

### 2. Détail d'une salle

![Détail d'une salle](docs/demo-02-detail-salle.png)

Fiche complète avant de réserver :

- prix à l'heure et origine du tarif (badge vert = tarif **réel**, sinon tarif **estimé**) ;
- capacité, type, quartier et équipements ;
- description du lieu et prix publics de l'espace ;
- carte et bouton « Itinéraire » vers Google Maps ;
- bouton « Réserver cette salle » (une connexion est demandée).

### 3. Réservation

![Réservation](docs/demo-03-reservation.png)

Formulaire protégé (connexion obligatoire) qui calcule le prix en direct :

1. choisir la date (les dates passées sont refusées) ;
2. saisir l'heure de début et de fin (durée minimale d'une heure, fin après le début) ;
3. consulter les créneaux déjà pris : un créneau ne peut pas en chevaucher un autre ;
4. confirmer : le total apparaît dans le récapitulatif.

Exemple : 3 h × 25 TND = 75 TND ; avec l'abonnement Pro (−30 %), le total est de 52,50 TND.

### 4. Mes réservations

![Mes réservations](docs/demo-04-mes-reservations.png)

Suivi des réservations du membre connecté :

- statut avec un badge coloré (confirmée, en attente, annulée) ;
- modification ou annulation possible, sauf pour une réservation déjà annulée ou passée ;
- total des réservations non annulées affiché en bas du tableau.

### 5. Abonnements

![Abonnements](docs/demo-05-abonnements.png)

Présentation des trois formules, qui donnent une réduction sur chaque réservation :

| Formule | Prix / mois | Réduction |
|---|---|---|
| Basic | 49 TND | 10 % |
| Pro | 129 TND | 30 % |
| Premium | 249 TND | 50 % |

Formule de calcul : `prix = durée (h) × tarif horaire × (1 − réduction)`.

### 6. Espace administrateur

![Espace administrateur](docs/demo-06-admin-salles.png)

Accessible uniquement au rôle `admin` (protégé par `roleGuard`) ; le lien « Admin » apparaît dans la barre de navigation.

- onglets **Salles**, **Abonnements** et **Réservations** ;
- ajout et modification via un formulaire validé avant envoi ;
- suppression avec demande de confirmation.

### Parcours de test

| Étape | Action |
|---|---|
| 1. Connexion membre | `sarra@example.tn` / `Membre123!` (abonnée Pro) |
| 2. Trouver une salle | Zone Grand Tunis, puis « 5B Coworking 1.0 — Salle de réunion » |
| 3. Réserver | Date future, 10h00 à 13h00 : total 52,50 TND |
| 4. Vérifier | Dans « Mes réservations », la ligne apparaît en « Confirmée » |
| 5. Espace admin | `admin@coworktn.tn` / `Admin123!`, onglet Réservations |


## Comptes de démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | `admin@coworktn.tn` | `Admin123!` |
| Membre (abonnement Pro) | `sarra@example.tn` | `Membre123!` |
| Membre (sans abonnement) | `ahmed@example.tn` | `Membre123!` |

La base SQLite est créée automatiquement au premier démarrage (50 salles, 3 formules, 3 comptes, réservations de démonstration).

## Fonctionnalités

**Membre** : liste des salles filtrable par zone, type, capacité et recherche · détail avec description, adresse et carte · disponibilités par créneau · réservation avec calcul du prix et réduction d'abonnement ·
modification et annulation de ses réservations · consultation des abonnements · inscription et connexion.

**Administrateur** : CRUD des salles · CRUD des formules d'abonnement · consultation et gestion de toutes les réservations.

**Techniques** : routes protégées (guards `authGuard` et `roleGuard`) · jeton JWT ajouté par un interceptor ·
gestion centralisée des erreurs · validations côté client et côté serveur · pages d'erreur 404.

## Documentation

| Document | Contenu |
|---|---|
| [docs/DONNEES-SALLES.md](docs/DONNEES-SALLES.md) | Les 50 salles réelles, sources, règles de tarif |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture, base de données, organisation du code |
| [docs/API.md](docs/API.md) | Routes de l'API REST |
| [docs/GUIDE-UTILISATEUR.md](docs/GUIDE-UTILISATEUR.md) | Utilisation de l'application |
| [docs/DOCKER.md](docs/DOCKER.md) | Explication des fichiers Docker |
| [docs/DEMARRAGE-SANS-DOCKER.md](docs/DEMARRAGE-SANS-DOCKER.md) | Lancement avec npm |
| [Endpoints Swagger](http://localhost:5000/swagger) | Documentation interactive de l'API |
| [Rapport du projet](Rapport-CoWorkTN-Ons-FDHILA.docx) | Rapport du projet |
| [Présentation de la soutenance](CoWorkTN-Presentation-Ons-FDHILA.pptx) | Support de la soutenance |

### Documentation de l'API (Swagger UI)

L'API est documentée avec Swagger UI, accessible sur http://localhost:5000/swagger. Elle suit la norme OpenAPI 3.0 (version 1.0.0). Les routes marquées d'un cadenas demandent un jeton JWT (bouton **Authorize**) ; les autres sont publiques.

**1. Vue d'ensemble**

![Vue d'ensemble de l'API](docs/01-endpoints.png)

Page d'accueil de la documentation : titre de l'API, description (le prix d'une réservation est calculé côté serveur : durée × tarif horaire, puis réduction de l'abonnement du membre), sélecteur de serveur et bouton **Authorize** pour saisir le jeton JWT. Les routes sont regroupées en cinq sections : Salles, Abonnements, Réservations, Authentification et Membres. La capture montre les routes des réservations (liste, création, détail, modification, suppression et annulation).

**2. Liste des salles : paramètres**

![GET /api/salles - paramètres](docs/02-endpoints.png)

Route `GET /api/salles` : elle retourne toutes les salles, avec trois filtres facultatifs : `type` (open-space, bureau-prive ou salle-reunion), `region` (Grand Tunis, Sousse, Sfax ou Monastir) et `capaciteMin`. Le bouton **Try it out** permet de tester la route directement.

**3. Liste des salles : réponses**

![GET /api/salles - réponses](docs/03-endpoints.png)

Réponses documentées pour cette route : **200** avec un exemple de salle au format JSON (nom, type, capacité, tarif horaire, équipements, image, espace, zone, ville, quartier, coordonnées, origine du tarif et source), et **400** « Données invalides » avec un message et la liste des erreurs.

**4. Modification d'une salle**

![PUT /api/salles/{id}](docs/04-endpoints.png)

Route `PUT /api/salles/{id}`, réservée aux administrateurs. Le paramètre `id` est obligatoire (entier dans l'URL) et le corps de la requête, en JSON, est obligatoire aussi. L'exemple fourni montre tous les champs modifiables d'une salle.

**5. Réservations, authentification et membres**

![Routes réservations, authentification et membres](docs/05-endpoints.png)

- **Réservations** : liste, création, détail, modification (`PUT`), suppression définitive (`DELETE`) et annulation (`PATCH /api/reservations/{id}/annuler`). Toutes demandent une connexion.
- **Authentification** : `POST /api/auth/login` (se connecter) et `POST /api/auth/register` (créer un compte membre) sont publiques ; `GET /api/auth/me` retourne l'utilisateur connecté.
- **Membres** : liste des membres et détail d'un membre.

**6. Membres et liste des schémas**

![Routes des membres et schémas](docs/06-endpoints.png)

Route `PUT /api/membres/{id}/abonnement` pour choisir ou changer de formule d'abonnement, puis début de la section **Schemas**, qui liste les modèles de données de l'API : Salle, SalleInput, Abonnement, AbonnementInput, Membre, Reservation et ReservationInput.

**7. Schéma d'une salle**

![Schéma Salle](docs/07-endpoints.png)

Détail du modèle `Salle` : chaque champ a son type, s'il peut être vide (`nullable`), ses limites (description de 400 caractères au maximum, latitude entre −90 et 90, longitude entre −180 et 180) et un exemple. Le champ `tarifSource` vaut `reel` (tarif publié par l'espace, à l'heure ou prix du jour ÷ 8) ou `estime` (tarif par défaut du projet).

## Tests

```bash
cd backend  && npm test          # 45 tests (tarification, validation, authentification, API)
cd frontend && npm run test:ci   # tests unitaires Angular (Vitest)
```

## Vérifier le déploiement Docker

```powershell
powershell -ExecutionPolicy Bypass -File .\verifier-deploiement.ps1   # Windows
./verifier-deploiement.sh                                             # Linux / macOS / Git Bash
```
