/**
 * Statut des produits chez le laboratoire, sur biolystes.com/catalogue
 * (JP, 15/10/2026 : des produits pas encore sortis étaient affichés comme
 * disponibles, certains avec le badge « Nouveau »).
 *
 * Le champ statut_labo vient de biolystes.pro (copie synchronisée de
 * src/data/products.ts, généré depuis la moisson). Ici : il correspond à la
 * moisson quand elle est sur ce Mac, aucun produit non actif n'a « Nouveau »
 * ni n'est commandable, et la page les montre après les disponibles, badgés.
 */
import { existsSync, readFileSync, realpathSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PRODUCTS, estCommandable, estNouveau, masqueAuCatalogue, mentionStatutLabo } from "@/data/catalogue-pro/products";
import CatalogPage from "@/pages/CatalogPage";
import { PRODUITS_VISIBLES as VISIBLES_MASQUAGE, estEnBas } from "@/data/masquage-catalogue";
import { badgeDisponibilite, estAVenir } from "@/data/disponibilite";

// biolystes.pro cache aussi les gommes (JP, 19/10/2026) : la page de la copie suit la même règle, un seul catalogue.
const PRODUITS_VISIBLES = VISIBLES_MASQUAGE.filter((p) => !masqueAuCatalogue(p));

const INDISPONIBLES = PRODUCTS.filter((p) => mentionStatutLabo(p));

describe("statut des produits chez le laboratoire (biolystes.com)", () => {
  it("chaque fiche du laboratoire porte le statut de la dernière moisson, quand elle est sur ce Mac", (ctx) => {
    const fichier = path.join(os.homedir(), "lystes-agents/catalogue-labo/catalogue-dernier.json");
    if (!existsSync(fichier)) {
      ctx.skip();
      return;
    }
    const moisson = JSON.parse(readFileSync(realpathSync(fichier), "utf8")) as { resume: { code: string; statut: string } }[];
    const statuts = new Map(moisson.map(({ resume }) => [resume.code, resume.statut]));
    // Les références de la moisson pas encore ajoutées au catalogue sont suivies dans biolystes.pro (a_ajouter).
    for (const p of PRODUCTS.filter((x) => x.code && x.status !== "retired")) {
      expect(p.statut_labo, `${p.code}, moisson plus récente : node scripts/statuts-moisson.mjs dans biolystes.pro, puis node scripts/sync-catalogue-pro.mjs ici`).toBe(statuts.get(p.code!));
    }
  });

  it("aucun produit non actif n'a le badge « Nouveau » ni ne peut être commandé", () => {
    expect(INDISPONIBLES.length).toBeGreaterThan(0);
    for (const p of INDISPONIBLES) {
      expect(estNouveau({ ...p, date_arrivee: "2026-10-15" }, new Date("2026-10-15T12:00:00")), p.code).toBe(false);
      expect(estCommandable(p), p.code).toBe(false);
    }
  });

  it("la page met tous les « Bientôt » en tête, puis les produits disponibles, les ruptures à la suite, jamais « Nouveau » sur eux", () => {
    const { container } = render(createElement(CatalogPage));
    const cartes = [...container.querySelectorAll("[data-produit]")];
    const slugs = cartes.map((c) => c.getAttribute("data-produit")!);
    // Les compléments alimentaires (masqués sauf images propres, JP 27/10/2026) sont rangés tout en bas, après tout le reste.
    const aVenir = PRODUITS_VISIBLES.filter((p) => p.status !== "retired" && estAVenir(p));
    const aVenirHaut = aVenir.filter((p) => !estEnBas(p));
    // Tous les « Bientôt » des soins et du maquillage occupent les premières places.
    expect(new Set(slugs.slice(0, aVenirHaut.length))).toEqual(new Set(aVenirHaut.map((p) => p.slug)));
    // Les compléments alimentaires ferment la liste.
    const nbEnBas = PRODUITS_VISIBLES.filter((p) => estEnBas(p)).length;
    for (const s of slugs.slice(-nbEnBas)) expect(estEnBas(PRODUCTS.find((p) => p.slug === s)!), s).toBe(true);
    for (const p of aVenir) {
      const carte = cartes[slugs.indexOf(p.slug)];
      expect(carte.querySelector("[data-badge-nouveau]"), p.slug).toBeNull();
      expect(carte.querySelector("[data-badge-statut]")?.textContent, p.slug).toBe(badgeDisponibilite(p));
    }
    const disponibles = new Set(PRODUITS_VISIBLES.filter((p) => p.status !== "retired" && !badgeDisponibilite(p) && !estEnBas(p)).map((p) => p.slug));
    const derniereDisponible = Math.max(...slugs.map((s, i) => (disponibles.has(s) ? i : -1)));
    for (const p of INDISPONIBLES.filter((x) => x.statut_labo === "OUT_OF_STOCK")) {
      expect(slugs.indexOf(p.slug), `${p.code} rupture après les disponibles`).toBeGreaterThan(derniereDisponible);
    }
  });

  it("la recherche d'un produit non commandable le montre et le dit : jamais « 0 produit » seul", () => {
    const cible = PRODUITS_VISIBLES.find((p) => p.status !== "retired" && badgeDisponibilite(p))!;
    const { container } = render(createElement(CatalogPage));
    fireEvent.change(screen.getByPlaceholderText("Rechercher un produit..."), { target: { value: cible.nom } });
    const affiches = [...container.querySelectorAll("[data-produit]")].map((c) => PRODUITS_VISIBLES.find((p) => p.slug === c.getAttribute("data-produit"))!);
    const aVenir = affiches.filter((p) => p.statut_labo === "COMING_SOON").length;
    const ruptures = affiches.filter((p) => p.statut_labo === "OUT_OF_STOCK").length;
    expect(affiches).toContain(cible);
    const compteur = screen.getByTestId("nombre-produits").parentElement!.textContent;
    if (aVenir) expect(compteur).toContain(`${aVenir} bientôt disponible${aVenir > 1 ? "s" : ""}`);
    if (ruptures) expect(compteur).toContain(`${ruptures} en rupture`);
  });

  it("sous 768 px, la barre a « Trier par », « TVA » et « Filtres » ; sans prix, pas de bouton TVA", () => {
    const boutons = (c: Element) => c.querySelectorAll("[data-barre-filtres] .barre-filtres-tel button");
    const { container } = render(createElement(CatalogPage));
    expect([...boutons(container)].map((b) => b.textContent!.trim())).toEqual(["Trier par", "TVA", "Filtres"]);
    expect(boutons(render(createElement(CatalogPage, { sansPrix: true })).container).length).toBe(2);
  });

  it("le bouton TVA passe les prix de HT à TTC (20 %), puis revient", () => {
    const { container } = render(createElement(CatalogPage));
    const prix = () => container.querySelector("[data-prix-carte]")!.textContent!;
    const montant = () => Number(prix().match(/[\d,]+/)![0].replace(",", "."));
    const ht = montant();
    expect(prix()).toMatch(/HT$/);
    fireEvent.click(container.querySelector("[data-tva]")!);
    expect(prix()).toMatch(/TTC$/);
    expect(montant()).toBeCloseTo(ht * 1.2, 2);
    fireEvent.click(container.querySelector("[data-tva]")!);
    expect(montant()).toBe(ht);
  });
});
