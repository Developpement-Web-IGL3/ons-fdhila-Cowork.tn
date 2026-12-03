/** Fabrique un jeton JWT de test (la signature n'est pas vérifiée côté frontend). */
export function jetonDeTest(expirationEnSecondes: number): string {
  return `entete.${btoa(JSON.stringify({ sub: 1, exp: expirationEnSecondes }))}.signature`;
}
