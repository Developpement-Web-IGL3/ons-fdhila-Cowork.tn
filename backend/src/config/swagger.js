const path = require("path");
const swaggerJsdoc = require("swagger-jsdoc");

const salleProps = {
  nom: { type: "string", example: "5B Coworking 1.0 — Salle de réunion" },
  type: {
    type: "string",
    enum: ["open-space", "bureau-prive", "salle-reunion"],
    example: "salle-reunion",
  },
  capacite: { type: "integer", minimum: 1, example: 8 },
  tarifHoraire: { type: "number", minimum: 0, example: 25 },
  equipements: {
    type: "array",
    items: { type: "string" },
    example: ["Projecteur", "Wi-Fi"],
  },
  actif: { type: "boolean", example: true },
  image: {
    type: "string",
    nullable: true,
    example: "/images/salles/01-5b-coworking-1-0-reunion.svg",
    description: "Chemin de l'image (dossier public du frontend)",
  },
  espace: { type: "string", nullable: true, example: "5B Coworking 1.0", description: "Nom de l'espace de coworking réel" },
  region: { type: "string", nullable: true, example: "Grand Tunis", description: "Zone : Grand Tunis, Sousse, Sfax ou Monastir" },
  ville: { type: "string", nullable: true, example: "Ariana" },
  quartier: { type: "string", nullable: true, example: "El Menzah" },
  adresse: { type: "string", nullable: true, example: "El Menzah, Ariana" },
  description: { type: "string", nullable: true, maxLength: 400, example: "Petite salle de réunion à l'heure dans le quartier d'El Menzah." },
  latitude: { type: "number", nullable: true, minimum: -90, maximum: 90, example: 36.842 },
  longitude: { type: "number", nullable: true, minimum: -180, maximum: 180, example: 10.163 },
  tarifSource: {
    type: "string", enum: ["reel", "estime"], example: "reel",
    description: "reel = tarif publié par l'espace (heure ou jour ÷ 8) ; estime = tarif par défaut du projet",
  },
  tarifIndicatif: { type: "string", nullable: true, example: "Salle de réunion dès 25 TND/h · open space dès 300 TND/mois" },
  source: { type: "string", nullable: true, example: "https://workin.space/fr/tunisie/ariana/5b-coworking-1-0", description: "Page publique d'où viennent les informations" },
};

const abonnementProps = {
  nom: { type: "string", example: "Pro" },
  prixMensuel: { type: "number", example: 129 },
  heuresIncluses: {
    type: "integer",
    nullable: true,
    example: 20,
    description: "null = heures illimitées",
  },
  reductionPourcent: { type: "number", minimum: 0, maximum: 100, example: 30 },
};

const reservationInputProps = {
  salleId: { type: "integer", example: 1 },
  membreId: { type: "integer", example: 1 },
  date: { type: "string", format: "date", example: "2026-12-10" },
  heureDebut: { type: "string", example: "09:00" },
  heureFin: { type: "string", example: "11:30" },
};

const options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "CoWorkTN API",
      version: "1.0.0",
      description:
        "API REST de réservation de salles de coworking. Le prix d'une réservation est calculé " +
        "côté serveur : durée × tarif horaire, puis réduction de l'abonnement du membre.",
    },
    servers: [{ url: "/", description: "Serveur local" }],
    tags: [
      {
        name: "Salles",
        description: "Gestion des salles et de leurs disponibilités",
      },
      {
        name: "Abonnements",
        description: "Formules d'abonnement (Basic, Pro, Premium)",
      },
      { name: "Réservations", description: "Réservations de salles" },
      { name: "Authentification", description: "Connexion et jeton JWT" },
      { name: "Membres", description: "Membres et choix de la formule" },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Jeton obtenu avec POST /api/auth/login",
        },
      },
      schemas: {
        Salle: {
          type: "object",
          properties: { id: { type: "integer", example: 1 }, ...salleProps },
        },
        SalleInput: {
          type: "object",
          required: ["nom", "type", "capacite", "tarifHoraire"],
          properties: salleProps,
        },
        Abonnement: {
          type: "object",
          properties: {
            id: { type: "integer", example: 2 },
            ...abonnementProps,
          },
        },
        AbonnementInput: {
          type: "object",
          required: ["nom", "prixMensuel", "reductionPourcent"],
          properties: abonnementProps,
        },
        Membre: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            nom: { type: "string", example: "Sarra Ben Ali" },
            email: { type: "string", example: "sarra@example.tn" },
            telephone: { type: "string", example: "20 123 456" },
            abonnementId: { type: "integer", nullable: true, example: 2 },
            role: { type: "string", enum: ["membre", "admin"], example: "membre" },
            dateDebutAbonnement: {
              type: "string",
              format: "date",
              nullable: true,
              example: "2026-11-01",
            },
          },
        },
        Reservation: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            ...reservationInputProps,
            prixTotal: {
              type: "number",
              example: 43.75,
              description: "Calculé par le serveur",
            },
            statut: {
              type: "string",
              enum: ["en-attente", "confirmee", "annulee"],
              example: "confirmee",
            },
          },
        },
        ReservationInput: {
          type: "object",
          required: ["salleId", "membreId", "date", "heureDebut", "heureFin"],
          properties: reservationInputProps,
        },
        Disponibilites: {
          type: "object",
          properties: {
            salleId: { type: "integer", example: 1 },
            date: { type: "string", format: "date", example: "2026-11-25" },
            creneauxOccupes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  reservationId: { type: "integer", example: 1 },
                  heureDebut: { type: "string", example: "09:00" },
                  heureFin: { type: "string", example: "11:30" },
                },
              },
            },
          },
        },
        Erreur: {
          type: "object",
          properties: {
            message: { type: "string", example: "Données invalides" },
            erreurs: { type: "array", items: { type: "string" } },
          },
        },
      },
      responses: {
        DonneesInvalides: {
          description: "Données invalides (400)",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Erreur" },
            },
          },
        },
        Introuvable: {
          description: "Ressource introuvable (404)",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Erreur" },
            },
          },
        },
        NonAuthentifie: {
          description: "Non authentifié : jeton absent, invalide ou expiré (401)",
          content: { "application/json": { schema: { $ref: "#/components/schemas/Erreur" } } },
        },
        Interdit: {
          description: "Accès refusé : rôle insuffisant ou ressource d'un autre membre (403)",
          content: { "application/json": { schema: { $ref: "#/components/schemas/Erreur" } } },
        },
        Conflit: {
          description: "Conflit (409)",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Erreur" },
            },
          },
        },
      },
    },
  },
    apis: [path.join(__dirname, "../routes/*.js").replace(/\\/g, "/")],
};

module.exports = swaggerJsdoc(options);
