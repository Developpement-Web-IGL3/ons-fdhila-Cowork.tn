const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");
const db = require("./db/database");

const app = express();

// Origines autorisées : celles de .env (séparées par des virgules) + tout localhost en développement
const origines = (process.env.CORS_ORIGIN || "http://localhost:4200")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""));

app.use(
  cors({
    origin: (origin, callback) => {
      const autorisee =
        !origin || // curl, Swagger UI
        origines.includes(origin) ||
        /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin); // n'importe quel port local
      callback(null, autorisee);
    },
  }),
);
app.use(express.json());

// Vérification rapide : le frontend et le script verifier-api.ps1 s'en servent
app.get("/api/health", (_req, res) => {
  const salles = db.prepare("SELECT COUNT(*) AS n FROM salles").get().n;
  res.json({ status: "ok", salles });
});

// Documentation Swagger UI (exigée par le prof)
app.use("/swagger", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get("/swagger.json", (_req, res) => res.json(swaggerSpec));
app.get("/", (_req, res) => res.redirect("/swagger"));

app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/salles", require("./routes/salles.routes"));
app.use("/api/abonnements", require("./routes/abonnements.routes"));
app.use("/api/reservations", require("./routes/reservations.routes"));
app.use("/api/membres", require("./routes/membres.routes"));

// 404 pour toute autre route
app.use((_req, res) => res.status(404).json({ message: "Route introuvable" }));

// JSON invalide, erreurs inattendues
app.use((err, _req, res, _next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Données invalides",
      erreurs: ["Corps JSON mal formé"],
    });
  }
  console.error(err);
  res.status(500).json({ message: "Erreur interne du serveur" });
});

module.exports = app;
