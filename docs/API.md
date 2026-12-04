# API REST de CoWorkTN

La documentation interactive est disponible sur Swagger : http://localhost:5000/swagger

## Authentification
| Méthode | Route | Description |
|---|---|---|
| POST | /api/auth/register | Inscription |
| POST | /api/auth/login | Connexion |

## Salles
| Méthode | Route | Description |
|---|---|---|
| GET | /api/salles | Liste des salles |
| POST | /api/salles | Créer une salle (administrateur) |

## Réservations
| Méthode | Route | Description |
|---|---|---|
| POST | /api/reservations | Créer une réservation |
| PUT | /api/reservations/:id | Modifier une réservation |
| DELETE | /api/reservations/:id | Annuler une réservation |

[Complétez avec les routes réelles de votre backend.]
