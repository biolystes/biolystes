/* Petites étiquettes grises sous la description d'une carte du catalogue.
   JP, 22/12/2026 : « Uniformiser les choses […] je préfère que tu mettes ça pour
   tout le monde », « Enlève Ecocert et mets juste ces badges-là » : deux actifs
   (à défaut un actif et un bienfait) sur chaque carte, jamais une certification,
   qui se lit dans la fiche du produit. */
export interface ProduitEtiquetable {
  nom?: string;
  ingredients?: string;
  star_features?: string[];
}

const LONGUEUR_MAX = 22;
/** Longueur de deux étiquettes sur une ligne : téléphone d'abord, puis plus large. */
const LONGUEURS_PAIRE = [22, 26, 44];
const SANS_INTERET =
  /^(divers|parfum|m[èe]che|glyc[ée]rine|hydroxyde|citrate|sarcosine|sodium pca|pca|éponge|manque de|inquiétude|peau sensible|éclaircissant|types de peau|vegan|halal|extraits?$|(fruits?|plantes?|végétal|baies|botaniques|fleurs?)$)|certifi|ecocert|cosmos|biologique|testé|^(sans parfum|très performant|actifs$|best-seller|extrait végétal|extraits? botanique|peaux mixtes|cire de soja naturelle|taches sombres)/i;
/** Noms raccourcis, sans changer l'ingrédient. */
const COURTS: [RegExp, string][] = [
  [/\([^)]*\)|[()]/g, ""],
  [/[’]/g, "'"],
  [/^[\d,.]+\s*%\s*(d'|de )?/i, ""],
  [/^(les|des|le|la|une?|avec du|enrichi en|à base de)\s+/i, ""],
  [/^(jus|gel|extrait)s? (de feuilles? )?(d'|de )alo[eè]s?( vera)?$/i, "Aloe vera"],
  [/^extraits? (de |d')(la |l')?((feuilles?|fleurs?|fruits?|graines?|écorces?|racines?) (de |d'))?/i, ""],
  [/^huile (de |d')(graines?|pépins?|noyaux?|écorces?) (de |d')/i, "Huile de "],
  [/^huile de (?=[aeiouyéèê])/i, "Huile d'"],
  [/^eau de fleurs? (de |d')/i, "Eau de "],
  [/ (hydrolysée?s?|végétalienn?e?s?|végétales?|végétaux|naturels?|minéraux naturels)$/i, ""],
  [/^hyaluronate de sodium$/i, "Acide hyaluronique"],
  [/^huile de tournesol$/i, "Tournesol"],
  [/^hydratation .*$/i, "Hydratation"],
  [/^(soins? )?anti-âge.*$/i, "Anti-âge"],
  [/^reconstitue l'hydratation$/i, "Hydratation"],
  [/^(hydratante?s?|réhydrate)$/i, "Hydratation"],
  [/^nourrissante?s?$/i, "Nutrition"],
  [/^légers?$/i, "Texture légère"],
  [/^inspiré des spas?$/i, "Esprit spa"],
  [/^rituel de bien-être.*$/i, "Bien-être"],
  [/^doux pour la peau$/i, "Douceur"],
  [/^pour les cheveux volumineux$/i, "Volume"],
];
const LOT =
  /^(coffret|bo[iî]t|collection|ensemble|lot|pack|gamme|kit|trousse|routine|rituel|duo|l[ea] (duo|bo[iî]te|collection|coffret)|les indispensables)/i;

const net = (x: string) => {
  let t = x.replace(/[\u200b\s]+/g, " ").trim();
  for (const [de, vers] of COURTS) t = t.replace(de, vers).trim();
  t = t.replace(/[.\s]+$/, "");
  if (t === t.toUpperCase() && t.length > 4) t = t.toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1).replace(/ (Hyaluronique|Jojoba)\b/g, (m) => m.toLowerCase());
};
const propres = (liste: string[]) => [
  ...new Set(liste.map(net).filter((x) => x.length > 2 && x.length <= LONGUEUR_MAX && !SANS_INTERET.test(x))),
];

/** La première paire qui tient dans la longueur donnée, dans l'ordre d'importance. */
const paire = (t: string[], longueur: number) => {
  for (let fin = 1; fin < t.length; fin++)
    for (let i = 0; i < fin; i++) if (t[i].length + t[fin].length <= longueur) return [t[i], t[fin]];
  return null;
};

export function etiquettesCarte(p: ProduitEtiquetable): string[] {
  // La virgule des décimales (« 0,3 % ») ne sépare pas deux actifs.
  const actifs = propres((p.ingredients ?? "").split(/,(?!\d)/));
  const nom = p.nom ?? "";
  const lot = LOT.test(nom) ? [/duo/i.test(nom) ? "Duo" : "Coffret"] : [];
  // Dernier recours, lu dans le nom du produit.
  const duNom = ([[/ginkgo/i, "Ginkgo"], [/yeux|cernes/i, "Contour des yeux"], [/^gel/i, "Texture gel"], [/fond de teint|correcteur/i, "Teint unifié"], [/bougie/i, "Ambiance"], [/mousse/i, "Texture mousse"], [/purifiant/i, "Purifiant"], [/spray/i, "En spray"], [/complète/i, "Gamme complète"]] as const)
    .filter(([m]) => m.test(nom))
    .map(([, e]) => e);
  const tout = [...new Set([...actifs, ...propres(p.star_features ?? []), ...lot, ...duNom])];
  for (const l of LONGUEURS_PAIRE.slice(0, 2)) {
    const a = paire(actifs, l);
    if (a) return a;
  }
  for (const l of LONGUEURS_PAIRE) {
    const b = paire(tout, l);
    if (b) return b;
  }
  return tout.slice(0, 1);
}
