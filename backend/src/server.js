require("dotenv").config();
const app = require("./app");

const PORT = Number(process.env.PORT) || 5000;
const HOST = "0.0.0.0"; // toutes les interfaces IPv4 (nécessaire aussi dans Docker à l'étape 10)

const server = app.listen(PORT, HOST, (err) => {
  if (err) {
    // Express 5 transmet l'erreur d'écoute ici
    console.error(`Impossible de démarrer sur le port ${PORT} :`, err.message);
    process.exit(1);
  }
  console.log(`API CoWorkTN : http://localhost:${PORT}`);
  console.log(`Swagger UI   : http://localhost:${PORT}/swagger`);
  console.log("Écoute sur   :", server.address());
});

// Express 4 émet l'erreur d'écoute sur l'événement 'error'
server.on("error", (err) => {
  console.error(
    err.code === "EADDRINUSE"
      ? `Le port ${PORT} est déjà utilisé par un autre programme.`
      : err,
  );
  process.exit(1);
});
