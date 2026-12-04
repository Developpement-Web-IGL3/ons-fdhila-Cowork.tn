import { calculerPrix, detailPrix } from './tarif';

describe('calcul du tarif (règle du cahier des charges, §5)', () => {
  it("exemple du PDF : Atlas 25 TND/h pendant 2h30, membre Pro (−30 %) → 43,75 TND", () => {
    expect(detailPrix(150, 25, 30)).toEqual({ prixBrut: 62.5, reduction: 18.75, prixTotal: 43.75 });
  });

  it("sans abonnement, le prix est durée × tarif horaire", () => {
    expect(calculerPrix(150, 25)).toBe(62.5);
  });

  it('Premium (−50 %) : 2h à 35 TND/h → 35 TND', () => {
    expect(calculerPrix(120, 35, 50)).toBe(35);
  });

  it('une durée nulle donne un prix nul', () => {
    expect(calculerPrix(0, 25, 30)).toBe(0);
  });
});
