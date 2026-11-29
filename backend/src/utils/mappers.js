const toSalle = (r) => ({
  ...r,
  equipements: JSON.parse(r.equipements),
  actif: !!r.actif,
});

module.exports = { toSalle };
