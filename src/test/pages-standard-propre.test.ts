/**
 * Les pages /formules-et-ingredients et /standard-de-beaute-propre (JP,
 * 13/11/2026) : ce qu'elles annoncent est contrôlé ici, pas seulement écrit.
 *
 * 1. Les huit familles « écartées de chaque formule du catalogue » sont
 *    cherchées dans la liste INCI de CHAQUE produit du catalogue (copie
 *    synchronisée) : un seul produit qui en contient une, et la page mentirait.
 * 2. Ne figurent pas sur la page les exclusions qui ne tiennent pas pour tous les
 *    produits (PEG et dérivés, colorants de synthèse, phénoxyéthanol, « sans
 *    sulfates »), ni « toutes les formules sont véganes / bio ».
 * 3. Aucun nom de laboratoire, aucun prix, aucun tiret long, jamais
 *    « fabrication à la commande » dans le texte des pages.
 * 4. Les articles du blog (src/actus/articles.ts) n'affirment rien que le catalogue
 *    ne prouve : ni « sans PEG », ni « sans colorants artificiels », ni packaging
 *    « recyclable » ou « FSC », ni « formules certifiées bio et véganes » (13/11/2026).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PRODUCTS } from "@/data/catalogue-pro/products";
import { citeLeFournisseur } from "@/lib/fournisseur-masque";

/** Les deux pages : seul leur texte est contrôlé (cartes-standard.tsx est du code, il n'a pas de texte à lui). */
const PAGES = ["src/pages/FormulesIngredientsPage.tsx", "src/pages/StandardBeautePropre.tsx"];

/** Le champ `inci` de la copie du catalogue contient la liste INCI, puis sa légende et le texte de présentation de la
    fiche d'origine (qui parle de « parabens » pour dire qu'il n'y en a pas) : on ne garde que la liste. */
function listeInci(champ: string): string {
  const coupe = champ.search(/\s[➀➁➂➃①②③④]\s|Origine naturelle|Natural origin|All Natural|You won't|COSMOS NATURAL certified/);
  return coupe >= 0 ? champ.slice(0, coupe) : champ;
}

/** Le texte du fichier, sans ses commentaires (qui nomment les règles). */
function sansCommentaires(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((ligne) => ligne.replace(/(^|\s)\/\/.*$/, ""))
    .join("\n");
}

const textes = PAGES.map((f) => ({ f, texte: sansCommentaires(readFileSync(f, "utf8")) }));
const toutLeTexte = textes.map((x) => x.texte).join("\n");

/** Les familles annoncées « absentes de chaque formule » (huit sur la page, une de plus dans les articles), avec la forme sous laquelle elles se lisent dans une liste INCI. */
const FAMILLES: Record<string, RegExp> = {
  parabènes: /paraben/i,
  "silicones et siloxanes": /dimethicone|methicone|siloxane|silicone|dimethiconol|cyclomethicone|\w+conol\b|silsesquioxane|siloxy/i,
  "SLS et SLES": /lauryl sulfate|laureth sulfate|lauryl sulphate|laureth sulphate|myreth sulfate|alkyl sulfate/i,
  microplastiques: /polyethylene\b|polypropylene|nylon|polymethyl methacrylate|\bpmma\b|polyurethane|acrylates (?:copolymer|crosspolymer)|polyquaternium/i,
  "donneurs de formaldéhyde": /formaldehyde|dmdm|imidazolidinyl|diazolidinyl|quaternium-15|bronopol|hydroxymethylglycinate|methenamine|benzylhemiformal/i,
  isothiazolinones: /isothiazolinone/i,
  "BHA et BHT": /\bbha\b|\bbht\b|butylated hydroxy/i,
  "huiles minérales": /paraffinum|petrolatum|mineral oil|microcrystalline wax|ozokerite|ceresin|isoparaffin/i,
  "filtres UV chimiques": /octocrylene|avobenzone|dibenzoylmethane|oxybenzone|benzophenone|methoxycinnamate|homosalate|octisalate|ethylhexyl salicylate|ethylhexyl triazone|bemotrizinol|bisoctrizole|bis-ethylhexyloxyphenol|tinosorb|uvinul|enzacamene|ensulizole|drometrizole|diethylamino hydroxybenzoyl/i,
};

describe("pages Formules et ingrédients, Standard de beauté propre : ce qu'elles annoncent est vrai", () => {
  const AVEC_INCI = PRODUCTS.filter((p) => (p.inci ?? "").trim().length > 20 && p.status !== "retired");
  const inciDe = (p: (typeof PRODUCTS)[number]) => listeInci(p.inci);

  it("le catalogue contrôlé n'est pas vide", () => {
    expect(AVEC_INCI.length).toBeGreaterThan(100);
  });

  for (const [famille, motif] of Object.entries(FAMILLES)) {
    it(`aucun produit du catalogue ne contient : ${famille}`, () => {
      const fautifs = AVEC_INCI.filter((p) => motif.test(inciDe(p))).map((p) => p.nom);
      expect(fautifs, `la page annonce « ${famille} » absents de chaque formule`).toEqual([]);
    });
  }

  it("la page n'annonce pas d'exclusion qui ne tient pas pour tous les produits", () => {
    expect(toutLeTexte).not.toMatch(/\bPEG\b/);
    expect(toutLeTexte).not.toMatch(/colorants? (?:de synth|artificiel)/i);
    expect(toutLeTexte).not.toMatch(/ph[ée]noxy[ée]thanol/i);
    expect(toutLeTexte).not.toMatch(/sans sulfates?/i);
  });

  it("jamais « toutes les formules » pour les mentions véganes, bio ou certifiées", () => {
    expect(toutLeTexte).not.toMatch(/tou(?:te)?s? (?:nos |les )?(?:formules?|produits?|soins?)[^.]{0,40}(?:v[ée]gan|bio\b|certifi)/i);
  });
});

describe("pages Formules et ingrédients, Standard de beauté propre : règles de Biolystes", () => {
  it("aucun nom de laboratoire, aucun lien vers lui, aucun mot qui y mène", () => {
    // le nom du fournisseur ne s'écrit jamais en clair dans le dépôt : src/lib/fournisseur-masque.ts le recompose à l'exécution
    expect(citeLeFournisseur(toutLeTexte)).toBe(false);
    expect(toutLeTexte).not.toMatch(/\bmandat|cpnp/i);
  });

  it("aucun prix", () => {
    expect(toutLeTexte).not.toMatch(/€|\beuros?\b|\bHT\b|\bTTC\b/);
  });

  it("aucun tiret long, jamais « fabrication à la commande »", () => {
    expect(toutLeTexte).not.toMatch(/[—–]/);
    expect(toutLeTexte).not.toMatch(/fabrication à la commande|fabriqu[ée]s? à la (?:commande|demande)/i);
  });

  it("les descriptions SEO tiennent en 160 caractères", () => {
    for (const { f, texte } of textes) {
      const m = texte.match(/const SEO_DESCRIPTION =\s*\n?\s*"([^"]+)"/);
      if (!m) continue;
      expect(m[1].length, f).toBeLessThanOrEqual(160);
    }
  });
});

describe("articles du blog (src/actus/articles.ts) : rien que le catalogue ne prouve pas", () => {
  const articles = sansCommentaires(readFileSync("src/actus/articles.ts", "utf8"));

  it("ni « sans PEG », ni « sans colorants artificiels »", () => {
    expect(articles).not.toMatch(/\bPEG\b/);
    expect(articles).not.toMatch(/colorants? (?:de synth|artificiel)/i);
  });

  it("aucune allégation d'emballage : ni « recyclable », ni « FSC »", () => {
    expect(articles).not.toMatch(/recyclables?|\bFSC\b/i);
  });

  it("jamais « certifiées bio et véganes » : la plupart des formules sont COSMOS, la grande majorité véganes", () => {
    expect(articles).not.toMatch(/certifi[ée]e?s? bio et v[ée]gan/i);
    expect(articles).not.toMatch(/Tous nos produits sont formul/i);
    expect(articles).not.toMatch(/produits cosmétiques bio et v[ée]gan/i); // jamais une allégation sur les produits d’un client cité
  });

  it("chaque famille annoncée « absente » est contrôlée plus haut contre la liste INCI de chaque produit", () => {
    const annoncees = articles.match(/Aucune formule du catalogue ne contient[^"]+/g) ?? [];
    expect(annoncees.length).toBeGreaterThan(0);
    const mots: Record<string, string> = {
      parabènes: "parabènes", silicones: "silicones et siloxanes", SLS: "SLS et SLES", microplastiques: "microplastiques",
      formaldéhyde: "donneurs de formaldéhyde", isothiazolinones: "isothiazolinones", BHA: "BHA et BHT", minérales: "huiles minérales",
      "filtres UV": "filtres UV chimiques",
    };
    for (const phrase of annoncees) {
      for (const [mot, famille] of Object.entries(mots)) {
        if (phrase.includes(mot)) expect(Object.keys(FAMILLES), `« ${mot} » annoncé sans contrôle`).toContain(famille);
      }
    }
  });
});

/* Phrases fausses retirées le 23/12/2026. Comptage sur les formules actives : PEG ou polysorbate,
   colorants de synthèse, phosphates, benzoates ou sorbates, gluten et fruits à coque sont présents
   dans une partie de la gamme ; toutes les formules ne sont ni bio ni véganes. */
const sources = (dossier: string): string[] =>
  readdirSync(dossier, { withFileTypes: true }).flatMap((e) => {
    const chemin = `${dossier}/${e.name}`;
    if (e.isDirectory()) return /src\/(test|integrations|data\/catalogue-pro)$/.test(chemin) ? [] : sources(chemin);
    /* filtres-catalogue.ts porte les libellés de filtres, vrais produit par produit (« Sans gluten »). */
    return /\.tsx?$/.test(e.name) && e.name !== "filtres-catalogue.ts" ? [chemin] : [];
  });

const INTERDITS: Record<string, RegExp> = {
  "certifié bio": /certifi[ée]e?s? bio\b(?!\s*\?)/i,
  "toute la gamme bio": /nos produits bio\b|tous nos produits sont certifi/i,
  "tout végan": /100\s?%\s?v[ée]gan|parfums?\s(?:100\s?%\s)?v[ée]gan/i,
  "100 % naturel": /100\s?%\s?naturel/i,
  "fabrication à la demande": /(?:production|fabrication|fabriqu\w*)\s[^."'<]{0,30}à la (?:demande|commande)/i,
  "exclusion fausse": /sans (?:PEG\b|colorants|phosphates|conservateurs synth|gluten|noix|fruits à coque|parfums synth)/i,
};

const EXCLUSIONS_PROUVEES = [
  "parabènes", "silicones", "sls", "sles", "sls ni sles", "filtres uv chimiques", "microplastiques",
  "isothiazolinones", "huiles minérales", "bha et bht", "bha ni bht", "donneurs de formaldéhyde",
];

describe("phrases fausses : elles ne reviennent sur aucune page", () => {
  const fichiers = sources("src").map((f) => ({ f, texte: sansCommentaires(readFileSync(f, "utf8")) }));

  for (const [nom, motif] of Object.entries(INTERDITS)) {
    it(`aucun texte : ${nom}`, () => {
      expect(fichiers.filter((x) => motif.test(x.texte)).map((x) => `${x.f} : ${x.texte.match(motif)?.[0]}`)).toEqual([]);
    });
  }

  for (const [fichier, motif] of [
    ["src/pages/QualitePage.tsx", /const exclusions = \[([\s\S]*?)\];/],
    ["src/pages/DecouvertePage.tsx", /\{\[("Parabènes"[^\]]*)\]\.map/],
    ["src/pages/PourquoiBiolystesPage.tsx", /const SANS = \[([\s\S]*?)\];/],
  ] as const) {
    it(`la liste d'exclusions ne porte que des familles prouvées : ${fichier}`, () => {
      const bloc = readFileSync(fichier, "utf8").match(motif)?.[1] ?? "";
      const mots = [...bloc.matchAll(/"([^"]+)"/g)].map((m) => m[1].replace(/^Sans /, "").toLowerCase());
      expect(mots.length).toBeGreaterThanOrEqual(8);
      expect(mots.filter((m) => !EXCLUSIONS_PROUVEES.includes(m))).toEqual([]);
    });
  }

  /* La moisson du catalogue n'est pas dans le dépôt : ce contrôle tourne sur le poste qui la tient. */
  const MOISSON = `${process.env.HOME}/lystes-agents/catalogue-labo/catalogue-dernier.json`;
  it.skipIf(!existsSync(MOISSON))("« plus de 100 produits certifiés COSMOS et véganes » tient sur le catalogue", () => {
    type Fiche = { langues: { en: { product_tags?: { name: string }[] } }; resume: { statut: string; certification: string | null } };
    const actifs = (JSON.parse(readFileSync(MOISSON, "utf8")) as Fiche[]).filter((x) => x.resume.statut === "actif");
    const lesDeux = actifs.filter((x) => /COSMOS/.test(x.resume.certification ?? "") && x.langues.en.product_tags?.some((t) => t.name === "Vegan"));
    expect(lesDeux.length).toBeGreaterThan(100);
  });
});

describe("socle : ni laboratoire, ni CPNP, ni mandat dans la section Responsabilité et les CGV", () => {
  for (const fichier of ["src/components/ResponsabiliteSection.tsx", "src/pages/CGVPage.tsx", "src/pages/QualitePage.tsx", "src/pages/PourquoiBiolystesPage.tsx", "src/pages/InfosPage.tsx", "src/pages/DecouvertePage.tsx", "src/pages/LinkPage.tsx", "src/pages/ConceptPage.tsx", "src/pages/FaqPage.tsx"]) {
    it(fichier, () => {
      const texte = readFileSync(fichier, "utf8");
      expect(texte).not.toMatch(/CPNP|\bmandat\b|laboratoire partenaire/i);
      expect(texte).not.toMatch(/recyclables?/i);
      expect(texte).not.toMatch(/laboratoire (?:fabricant )?(?:est|assume)|le labo\b/i);
    });
  }
});
