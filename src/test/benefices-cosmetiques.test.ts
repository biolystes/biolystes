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

  it("garde des largeurs variées, les points et une hauteur commune sur mobile", () => {
    expect(styles).toContain("width:625.82px;flex-basis:625.82px");
    expect(styles).toContain("width:calc(379px * 1286 / 962 + 36px)");
    expect(montage).not.toContain("width: calc(100vw - 48px)");
    expect(montage).not.toContain("aspect-ratio: 973 / 616");
    expect(montage).not.toContain(".cartes6-dots { display: none");
  });

  it("monte la fiche produit avec son animation de conversation", () => {
    expect(apercus).toContain("/demo-eclose-benefices/index.html?landing=1&loop=1");
    expect(apercus).toContain('type: "lh-media"');
    expect(apercus).toContain("conversation: [");
    expect(apercus).toContain('qui: "cliente"');
    expect(apercus).toContain('qui: "agent"');
  });

  it("nomme et décrit le produit montré dans la vidéo", () => {
    expect(apercus).toContain('nom: "Cure beauté quotidienne<br>éclat et vitalité"');
    expect(apercus).toContain(
      'desc: "Une formule quotidienne de vitamines et minéraux qui soutient la peau de l’intérieur, en complément des soins appliqués."',
    );
    expect(apercus).not.toContain("Huile corporelle");
    expect(apercus).not.toContain("oméga 6 et 9");
  });

  it("remplace la photo du produit par sa vidéo", () => {
    expect(apercus).toContain('kind: "video"');
    expect(apercus).toContain("src: huileVideo.url");
    expect(apercus).toContain("poster: huilePoster.url");
    expect(apercus).not.toContain("kind: \"image\"");
    for (const pointer of [
      "src/assets/huile-corporelle-video.mp4.asset.json",
      "src/assets/huile-corporelle-poster.jpg.asset.json",
    ]) {
      const asset = JSON.parse(readFileSync(pointer, "utf8"));
      expect(asset.url).toMatch(/^\/__l5e\/assets-v1\//);
    }
    /* La démo pose l'image d'attente et reste fixe en animation réduite. */
    const demo = readFileSync("public/demo-eclose-benefices/eclose.js", "utf8");
    expect(demo).toContain("el.poster = d.poster");
    expect(demo).toContain("prefers-reduced-motion: reduce");
    expect(demo).toContain("autoplay: !reduit");
  });

  it("utilise les quatre photos d’avis fournies depuis Lystes AI", () => {
    const avis = html.split('<div class="wf wf-avis">')[1]?.split('<h4>')[0] ?? "";
    for (const photo of ["avis-creme-corps.webp", "avis-exfoliant.webp", "avis-huile-corps.webp", "avis-gommage.webp"]) {
      expect(avis).toContain(photo);
    }
    expect(avis.match(/<img /g)).toHaveLength(6);
    expect(avis).not.toContain("/images/clients/valthea-");
  });

  it("utilise le tableau de bord actuel avec des diagnostics, sans essayages", () => {
    expect(analystes).toContain("vg-analystes-accueil");
    expect(analystes).toContain("Biolystes AI · démonstration");
    expect(analystes).toContain('["Diagnostics", "+12 %", "vs 30 j précédents"]');
    expect(analystes).not.toContain(">Essayages<");
  });
});
