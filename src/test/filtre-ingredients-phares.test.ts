/* Filtre « Ingrédients phares » (20/12/2026) : karité, coco, aloé vera, ricin, lus dans l'INCI réel. */
import { describe, it, expect } from "vitest";
import { PRODUITS_VISIBLES } from "@/data/masquage-catalogue";
import { INGREDIENTS_PHARES, correspond, optionsFiltres, selectionVide } from "@/lib/filtres-catalogue";

describe("filtre Ingrédients phares", () => {
  it("propose les quatre ingrédients, dans l'ordre", () => {
    expect(optionsFiltres().phare.map((o) => o.valeur)).toEqual(["Karité", "Coco", "Aloé vera", "Ricin"]);
  });
  it("chaque produit retenu porte l'ingrédient dans son INCI", () => {
    for (const [nom, re] of INGREDIENTS_PHARES) {
      const s = selectionVide();
      s.phare.add(nom);
      const liste = PRODUITS_VISIBLES.filter((p) => correspond(p, s));
      expect(liste.length, nom).toBeGreaterThan(0);
      for (const p of liste) expect(re.test(p.inci.toLowerCase()), `${nom}:${p.slug}`).toBe(true);
    }
  });
});
