const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const dbPath = process.env.DB_PATH || "./data/coworktn.db";
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS salles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('open-space','bureau-prive','salle-reunion')),
    capacite INTEGER NOT NULL CHECK (capacite >= 1),
    tarifHoraire REAL NOT NULL CHECK (tarifHoraire > 0),
    equipements TEXT NOT NULL DEFAULT '[]',
    actif INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS abonnements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL UNIQUE,
    prixMensuel REAL NOT NULL CHECK (prixMensuel >= 0),
    heuresIncluses INTEGER,                       -- NULL = illimitées
    reductionPourcent REAL NOT NULL CHECK (reductionPourcent BETWEEN 0 AND 100)
  );

  CREATE TABLE IF NOT EXISTS membres (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    telephone TEXT,
    abonnementId INTEGER REFERENCES abonnements(id) ON DELETE SET NULL,
    dateDebutAbonnement TEXT
  );

  CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    salleId INTEGER NOT NULL REFERENCES salles(id),
    membreId INTEGER NOT NULL REFERENCES membres(id),
    date TEXT NOT NULL,
    heureDebut TEXT NOT NULL,
    heureFin TEXT NOT NULL,
    prixTotal REAL NOT NULL,
    statut TEXT NOT NULL DEFAULT 'confirmee'
      CHECK (statut IN ('en-attente','confirmee','annulee'))
  );
`);

// Données initiales (uniquement si la base est vide)
if (db.prepare("SELECT COUNT(*) AS n FROM salles").get().n === 0) {
  const seed = db.transaction(() => {
    const addSalle = db.prepare(
      "INSERT INTO salles (nom, type, capacite, tarifHoraire, equipements) VALUES (?,?,?,?,?)",
    );
    [
      [
        "Atlas",
        "salle-reunion",
        8,
        25,
        ["Projecteur", "Tableau blanc", "Wi-Fi"],
      ],
      ["Carthage", "open-space", 20, 8, ["Wi-Fi", "Café illimité"]],
      ["Sidi Bou", "bureau-prive", 4, 18, ["Bureaux", "Imprimante", "Wi-Fi"]],
      [
        "Médina",
        "salle-reunion",
        12,
        35,
        ["Visioconférence", "Écran 4K", "Wi-Fi"],
      ],
      ["Hannibal", "bureau-prive", 2, 12, ["Bureau", "Wi-Fi"]],
    ].forEach(([n, t, c, p, e]) => addSalle.run(n, t, c, p, JSON.stringify(e)));

    const addAbo = db.prepare(
      "INSERT INTO abonnements (nom, prixMensuel, heuresIncluses, reductionPourcent) VALUES (?,?,?,?)",
    );
    addAbo.run("Basic", 49, 5, 10);
    addAbo.run("Pro", 129, 20, 30);
    addAbo.run("Premium", 249, null, 50);

    const addMembre = db.prepare(
      "INSERT INTO membres (nom, email, telephone, abonnementId, dateDebutAbonnement) VALUES (?,?,?,?,?)",
    );
    addMembre.run(
      "Sarra Ben Ali",
      "sarra@example.tn",
      "20 123 456",
      2,
      "2026-11-01",
    );
    addMembre.run(
      "Ahmed Trabelsi",
      "ahmed@example.tn",
      "22 456 789",
      null,
      null,
    );

    const addResa = db.prepare(
      `INSERT INTO reservations (salleId, membreId, date, heureDebut, heureFin, prixTotal, statut)
       VALUES (?,?,?,?,?,?,?)`,
    );
    addResa.run(1, 1, "2026-11-25", "09:00", "11:30", 43.75, "confirmee");
    addResa.run(2, 1, "2026-11-26", "14:00", "16:00", 11.2, "en-attente");
    addResa.run(4, 1, "2026-12-02", "10:00", "13:00", 73.5, "annulee");
    addResa.run(1, 2, "2026-11-25", "14:00", "16:00", 50, "confirmee");
  });
  seed();
}

module.exports = db;
