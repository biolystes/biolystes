import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync("src/components/benefices-cosmetiques.tmpl.html", "utf8");
const montage = readFileSync("src/components/BeneficesCosmetiques.tsx", "utf8");
const apercus = readFileSync("src/components/EcommerceBenefitPreview.tsx", "utf8");
const analystes = readFileSync("src/components/BeneficesAnalystes.tsx", "utf8");
const styles = readFileSync("src/components/ecommerce-benefit-previews.css", "utf8");

describe("bénéfices IA cosmétiques", () => {
  it("présente Biolystes AI sans reparler de Cléa", () => {
    expect(html).toContain("Allez");
    expect(html).toContain("avec Biolystes AI");
    expect(html).toContain("votre marque");
    expect(html).not.toContain("Cléa");
    expect(html).not.toContain("{{t");
  });

  it("ne contient aucun exemple de mode", () => {
    expect(html.toLowerCase()).not.toMatch(/fashion|vêtement|essayage|lookbook|veste/);
  });

  it("conserve les onze cartes cosmétiques et leurs quatre grands aperçus", () => {
    const cartes = html.match(/<h4>/g) ?? [];
    expect(cartes).toHaveLength(11);
    for (const kind of ["product", "brain", "analysts", "copilot"]) {
      expect(html).toContain(`id="benefit-${kind}-slot"`);
    }
  });

  it("reprend le cerveau pistache de la page d’accueil Lystes AI", () => {
    expect(apercus).toContain("/cerveau-carte-benefices/index.html?tour=1&visite=pistache");
    expect(styles).toContain("--gestion-pistache:83 70% 86%");
    expect(styles).toContain("--muted:240 9% 98%");
  });

  it("reprend les dimensions mobiles du carrousel Lystes AI", () => {
    expect(montage).toContain("width: calc(100vw - 48px); flex-basis: calc(100vw - 48px)");
    expect(montage).toContain("aspect-ratio: 973 / 616");
    expect(montage).toContain("padding: 12px; scroll-snap-align: start");
  });

  it("utilise le tableau de bord actuel avec des diagnostics, sans essayages", () => {
    expect(analystes).toContain("vg-analystes-accueil");
    expect(analystes).toContain("Biolystes AI · démonstration");
    expect(analystes).toContain('["Diagnostics", "+12 %", "vs 30 j précédents"]');
    expect(analystes).not.toContain(">Essayages<");
  });
});
