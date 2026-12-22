/* Petites étiquettes grises sous la description d'une carte du catalogue.
   JP, 22/12/2026 : « pourquoi certains ont le badge éco-cert et d'autres pas ?
   Ça fait comme s'il y a beaucoup de produits qui sont pas sérieux. »
   Un produit certifié montre sa certification ; un autre montre ses actifs,
   ou à défaut ses bienfaits. Une certification n'est jamais supposée. */
export interface ProduitEtiquetable {
  certifications: string[];
  ingredients?: string;
  star_features?: string[];
}

const LONGUEUR_MAX = 28;
const SANS_INTERET = /^(divers|miscellaneous|parfum|glycérine|hydroxyde|citrate|sarcosine|manque de|peau sensible|éclaircissant)/i;

const propres = (liste: string[]) =>
  liste
    .map((t) => t.replace(/\s+/g, " ").replace(/[.\s]+$/, "").trim())
    .filter((t) => t.length > 2 && t.length <= LONGUEUR_MAX && !SANS_INTERET.test(t))
    .map((t) => t.charAt(0).toUpperCase() + t.slice(1))
    .slice(0, 2);

export function etiquettesCarte(p: ProduitEtiquetable): string[] {
  if (p.certifications.length) return p.certifications;
  // La virgule des décimales (« 0,3 % ») ne sépare pas deux actifs.
  const actifs = propres((p.ingredients ?? "").split(/,(?!\d)/));
  return actifs.length ? actifs : propres(p.star_features ?? []);
}
