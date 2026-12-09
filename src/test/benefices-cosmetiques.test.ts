import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync("src/components/benefices-cosmetiques.tmpl.html", "utf8");

describe("bénéfices IA cosmétiques", () => {
  it("présente Biolystes AI sans reparler de Cléa", () => {
    expect(html).toContain("Ce qu’apporte");
    expect(html).toContain("Biolystes AI à");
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
});
