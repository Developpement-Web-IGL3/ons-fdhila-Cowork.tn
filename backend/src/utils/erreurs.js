const donneesInvalides = (res, erreurs) =>
  res.status(400).json({ message: "Données invalides", erreurs });
const introuvable = (res, quoi) =>
  res.status(404).json({ message: `${quoi} introuvable` });
const conflit = (res, message) => res.status(409).json({ message });

module.exports = { donneesInvalides, introuvable, conflit };
