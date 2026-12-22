/**
 * /catalogue = le catalogue de biolystes.pro (JP, 14/10/2026).
 *
 * Les données de src/data/catalogue-pro/ sont une copie synchronisée de
 * biolystes/commandcenterbiolystes (scripts/sync-catalogue-pro.mjs). Ce test
 * échoue si la copie est retouchée à la main, si biolystes.pro a changé
 * depuis la dernière synchronisation, si le nom du laboratoire apparaît, ou
 * si la page n'affiche plus tous les produits ou affiche des prix de packs.
 *
 * S'il échoue sur « identique à biolystes.pro » : relancer
 * `node scripts/sync-catalogue-pro.mjs`, jamais modifier les données ici.
 * S'il échoue sur « la page de biolystes.pro n'a pas changé » : reporter le
 * changement de src/pages/CataloguePage.tsx de biolystes.pro dans
 * src/pages/CatalogPage.tsx (badge, filtre…), puis relancer la synchro.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CATEGORIES, NOMBRE_PRODUITS_COMMANDABLES, PRODUCTS, estCommandable, estNouveau, masqueAuCatalogue } from "@/data/catalogue-pro/products";
import imagesApprouvees from "@/data/catalogue-pro/images-approuvees.json";
import source from "@/data/catalogue-pro/source.json";
import { estAVenir } from "@/data/disponibilite";
import { CATEGORIES_VISIBLES, PRODUITS_VISIBLES as VISIBLES_MASQUAGE, estEnBas } from "@/data/masquage-catalogue";
import { citeLeFournisseur } from "@/lib/fournisseur-masque";
import CatalogPage, { getProductImage } from "@/pages/CatalogPage";
import tarifsSite from "@/data/catalogue-pro/tarifs-catalogue.json";
import { euros, offreGros, type Tarifs } from "@/lib/tarifs-catalogue";
import { FICHIER_COMPOSANT, FICHIER_PRODUITS, FICHIERS_TARIFS, codesProduits, lireFichier, lireImagesApprouvees, sha256 } from "../../scripts/catalogue-pro-commun.mjs";

// biolystes.pro cache aussi les gommes (JP, 19/10/2026) : la page de la copie suit la même règle, un seul catalogue.
const PRODUITS_VISIBLES = VISIBLES_MASQUAGE.filter((p) => !masqueAuCatalogue(p));

const DOSSIER = path.resolve(__dirname, "../data/catalogue-pro");
const codes = codesProduits as (src: string) => string[];
const copie = readFileSync(path.join(DOSSIER, "products.ts"), "utf8");

describe("catalogue de biolystes.com = catalogue de biolystes.pro", () => {
  it("la copie n'a pas été retouchée à la main", () => {
    expect(sha256(copie)).toBe(source.sha256);
    expect(PRODUCTS.length).toBe(source.nombre);
    expect(sha256(PRODUCTS.map((p) => p.slug).join("\n"))).toBe(source.codes_sha256);
    expect(codes(copie)).toEqual(PRODUCTS.map((p) => p.slug));
  });

  it("identique à biolystes.pro (branche main) : produits, codes, photos, page", async (ctx) => {
    let distant: string;
    try {
      distant = lireFichier(FICHIER_PRODUITS);
    } catch {
      // Ni `gh` ni réseau (intégration continue hors du Mac de JP) : rien à comparer.
      ctx.skip();
      return;
    }
    const codesPro = codes(distant);
    expect(PRODUCTS.length, "nombre de produits").toBe(codesPro.length);
    expect(PRODUCTS.map((p) => p.slug), "codes des produits").toEqual(codesPro);
    expect(sha256(copie), "products.ts diffère : relancer node scripts/sync-catalogue-pro.mjs").toBe(sha256(distant));
    // Table fermée à la lecture publique : on juge alors la copie figée elle-même.
    expect(
      sha256((await lireImagesApprouvees()) ?? readFileSync(path.join(DOSSIER, "images-approuvees.json"), "utf8")),
      "photos approuvées de biolystes.pro changées : relancer node scripts/sync-catalogue-pro.mjs",
    ).toBe(source.images_sha256);
    expect(
      sha256(lireFichier(FICHIER_COMPOSANT)),
      "la page de biolystes.pro a changé : reporter le changement dans src/pages/CatalogPage.tsx, puis relancer la synchro",
    ).toBe(source.composant_sha256);
    for (const [origine, copieTarifs] of Object.entries(FICHIERS_TARIFS)) {
      expect(readFileSync(path.resolve(__dirname, "../..", copieTarifs), "utf8") === lireFichier(origine), `${copieTarifs} diffère : relancer node scripts/sync-catalogue-pro.mjs`).toBe(true);
    }
  }, 60_000);

  it("le nom du laboratoire n'apparaît dans aucune donnée ni aucune image", () => {
    for (const p of PRODUCTS) {
      expect(citeLeFournisseur(JSON.stringify(p)), p.slug).toBe(false);
      expect(citeLeFournisseur(getProductImage(p)), p.slug).toBe(false);
    }
    expect(citeLeFournisseur(JSON.stringify(imagesApprouvees))).toBe(false);
  });

  it("la page affiche tous les produits et l'INCI, sans aucun prix", () => {
    const { container } = render(createElement(CatalogPage));
    // Les compléments alimentaires sont masqués (data/masquage-catalogue.ts), sauf ceux dont l'image est vérifiée propre.
    expect(container.querySelectorAll("[data-produit]").length).toBe(PRODUITS_VISIBLES.length);
    fireEvent.click(container.querySelector('[data-filtre="categorie"]')!);
    // Un seul chiffre : pastille « Tous les produits » = compteur de liste,
    // les produits commandables, compléments alimentaires compris, retirés exclus.
    expect(NOMBRE_PRODUITS_COMMANDABLES).toBe(PRODUCTS.filter((p) => estCommandable(p) && !masqueAuCatalogue(p)).length);
    const commandables = PRODUITS_VISIBLES.filter((p) => estCommandable(p)).length;
    expect(container.querySelector('[data-compteur="pastille-all"]')?.textContent).toBe(`(${commandables})`);
    expect(screen.getByTestId("nombre-produits").textContent).toBe(`${commandables} produits`);
    const texte = container.textContent ?? "";
    // JP, 29/10/2026 : prix HT des produits visibles sur /catalogue ; jamais les prix des packs.
    expect(texte).toMatch(/\d+,\d{2}\s*€\s*HT/);
    for (const interdit of [/599\s*€/, /1[\s\u00a0\u202f]?499\s*€/, /2[\s\u00a0\u202f]?999\s*€/, /Nos Offres/i, /Pack (Design|Standard|IA)/]) {
      expect(texte, String(interdit)).not.toMatch(interdit);
    }

    const fiches = [...container.querySelectorAll("[data-produit]")];
    const nouveautes = PRODUITS_VISIBLES.filter((p) => estNouveau(p));
    // Badge de 60 jours : passé ce délai, il peut n'y avoir ni nouveauté ni pastille.
    // Ordre par défaut : tous les « Bientôt », puis les nouveautés, puis le reste.
    // (les compléments alimentaires « Bientôt » sont rangés tout en bas, après tout le reste.)
    const nbAVenir = PRODUITS_VISIBLES.filter((p) => p.status !== "retired" && estAVenir(p) && !estEnBas(p)).length;
    expect(fiches.slice(nbAVenir, nbAVenir + nouveautes.length).map((f) => f.getAttribute("data-produit")).sort(), "nouveautés après les « Bientôt »").toEqual(nouveautes.map((p) => p.slug).sort());
    expect(container.querySelectorAll("[data-badge-nouveau]").length).toBe(nouveautes.filter((p) => !p.status).length);
    // Les nouveautés se retrouvent dans le filtre « Étiquette » : le même nombre que les badges.
    fireEvent.click(container.querySelector('[data-filtre="etiquette"]')!);
    const optionNouveau = container.querySelector('[data-option-filtre="Nouveau"]');
    expect(optionNouveau ? 1 : 0).toBe(nouveautes.length ? 1 : 0);
    expect(texte).toContain("Compléments alimentaires");
    expect(texte).not.toMatch(/Supplements/);

    const avecInci = PRODUITS_VISIBLES.find((p) => p.inci && p.prix_ht != null)!;
    fireEvent.click(container.querySelector(`[data-produit="${avecInci.slug}"]`)!);
    const fiche = screen.getByRole("dialog");
    expect(fiche.textContent).toContain("Composition INCI");
    expect(fiche.textContent).toContain(avecInci.inci.slice(0, 40));
    // JP, 22/12/2026 : prix HT seulement, prix de gros avec sa quantité, la jauge s'ouvre au clic.
    const prixFiche = screen.getByTestId("prix-fiche").textContent!;
    expect(prixFiche).toContain(`${euros(avecInci.prix_ht!)} HT`);
    expect(prixFiche).not.toContain("TTC");
    expect(container.textContent).not.toContain("TTC");
    const tarifs = tarifsSite as unknown as Tarifs;
    const avecGros = PRODUITS_VISIBLES.filter((p) => offreGros(p, tarifs) && estCommandable(p));
    expect(container.querySelectorAll("[data-prix-gros]").length).toBe(avecGros.length);
    for (const pastille of container.querySelectorAll("[data-prix-gros]")) expect(pastille.textContent).toMatch(/€dès .+ pièces$/);
    // Prix de vente conseillés (JP, 29/10/2026) : bas du marché, intermédiaire, haut de gamme.
    const pc = screen.getByTestId("prix-conseilles").textContent ?? "";
    for (const lib of ["Bas du marché", "Intermédiaire", "Haut de gamme"]) expect(pc).toContain(lib);

    fireEvent.click(container.querySelector(`[data-produit="${avecGros[0].slug}"]`)!);
    fireEvent.click(container.querySelector("[data-ouvre-jauge]")!);
    expect(document.querySelector("[data-jauge] [data-prix-unitaire]")?.textContent).toBe(euros(offreGros(avecGros[0], tarifs)!.paliers[1].prix));
  });

  it("/nouveautes et /nos-soins (sansPrix) : aucun prix, ni sur les cartes ni dans la fiche", () => {
    const { container } = render(createElement(CatalogPage, { sansPrix: true }));
    expect(container.textContent).not.toMatch(/€|TTC/);
    const p = PRODUITS_VISIBLES.find((x) => offreGros(x, tarifsSite as unknown as Tarifs))!;
    fireEvent.click(container.querySelector(`[data-produit="${p.slug}"]`)!);
    expect(container.querySelector('[role="dialog"]')!.textContent).not.toMatch(/€|TTC/);
    expect(container.querySelector("[data-ouvre-jauge]")).toBeNull();
  });

  it("chaque pastille de catégorie donne le nombre du compteur de liste une fois ouverte", () => {
    const { container } = render(createElement(CatalogPage));
    for (const cat of CATEGORIES_VISIBLES) {
      fireEvent.click(container.querySelector('[data-filtre="categorie"]')!);
      if (container.querySelector('[data-panneau-liste="categorie"]') === null) fireEvent.click(container.querySelector('[data-filtre="categorie"]')!);
      const pastille = container.querySelector(`[data-compteur="pastille-${cat.id}"]`)!;
      const attendu = pastille.textContent!.replace(/\D/g, "");
      fireEvent.click(pastille.closest("button")!);
      expect(screen.getByTestId("nombre-produits").textContent!.replace(/\D/g, ""), cat.id).toBe(attendu);
    }
  });

  it("les produits retirés restent visibles, en fin de liste, marqués non commandables", () => {
    const { container } = render(createElement(CatalogPage));
    const retires = PRODUCTS.filter((p) => p.status === "retired").map((p) => p.slug);
    expect(retires.length).toBeGreaterThan(0);
    const fiches = [...container.querySelectorAll("[data-produit]")];
    // Les produits retirés ferment la liste des soins ; seuls les compléments alimentaires (rangés tout en bas) passent après.
    const horsBas = fiches.filter((f) => !estEnBas(PRODUITS_VISIBLES.find((p) => p.slug === f.getAttribute("data-produit"))!));
    const fin = horsBas.slice(-retires.length);
    expect(fin.map((f) => f.getAttribute("data-produit")).sort()).toEqual([...retires].sort());
    for (const f of fin) expect(f.textContent).toContain("Non commandable");
    expect(fiches.filter((f) => f.textContent!.includes("Non commandable")).length).toBe(retires.length);
  });
});
