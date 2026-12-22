/* JP, 22/12/2026 : « Uniformiser les choses », « Enlève Ecocert et mets juste ces badges-là » :
   deux étiquettes d'actifs ou de bienfaits sur chaque carte, jamais une certification.
   Et : « les prix que tu mets là, j'espère que ce sont les prix sans promo ». */
import { existsSync, readFileSync, realpathSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PRODUCTS } from "@/data/catalogue-pro/products";
import tarifs from "@/data/catalogue-pro/tarifs-catalogue.json";
import { etiquettesCarte } from "@/lib/etiquettes-carte";

describe("étiquettes des cartes du catalogue", () => {
  it("chaque carte en a exactement deux, différentes", () => {
    const ecarts = PRODUCTS.filter((p) => new Set(etiquettesCarte(p)).size !== 2).map((p) => p.nom);
    expect(ecarts).toEqual([]);
  });
  it("aucune ne parle de certification", () => {
    const fautes = PRODUCTS.flatMap(etiquettesCarte).filter((e) => /ecocert|cosmos|certifi|bio(?!t)|vegan|halal/i.test(e));
    expect(fautes).toEqual([]);
  });
});

describe("prix du catalogue", () => {
  it("un produit en promotion au laboratoire garde son prix plein, moisson du même jour", (ctx) => {
    const f = path.join(os.homedir(), "lystes-agents/catalogue-labo/catalogue-dernier.json");
    if (!existsSync(f) || !realpathSync(f).includes(tarifs.moisson)) return ctx.skip();
    const lus = JSON.parse(readFileSync(realpathSync(f), "utf8")) as { resume: { code: string; prix_fr_ht: number }; langues: { fr?: { is_on_sale?: boolean } } }[];
    const promos = lus.filter((x) => x.langues.fr?.is_on_sale && x.resume.code in tarifs.produits);
    expect(promos.length).toBeGreaterThan(0);
    for (const { resume } of promos) expect((tarifs.produits as Record<string, { ht: number }>)[resume.code].ht, resume.code).toBeCloseTo(resume.prix_fr_ht, 2);
  });
});
