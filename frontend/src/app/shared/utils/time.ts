export function enMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function dureeMinutes(heureDebut: string, heureFin: string): number {
  return enMinutes(heureFin) - enMinutes(heureDebut);
}
/** Date du jour au format AAAA-MM-JJ (fuseau local). */
export function aujourdhui(): string {
  return new Date().toLocaleDateString('en-CA');
}