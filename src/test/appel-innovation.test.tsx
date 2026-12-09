/* 09/12/2026, JP : le bouton « Découvrir nos innovations » de la section
   « Toujours plus d'innovation » de l'accueil doit ouvrir lystes.ai dans une
   nouvelle page, et non la page /innovation du site. */
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/* framer-motion (whileInView) observe la visibilité des blocs : jsdom n'a pas
   d'IntersectionObserver, on lui donne une version vide pour monter la section. */
class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
if (!("IntersectionObserver" in globalThis)) {
  (globalThis as Record<string, unknown>).IntersectionObserver = IntersectionObserverStub;
}

import AppelInnovation from "@/components/innovation/AppelInnovation";

describe("« Découvrir nos innovations » de l'accueil", () => {
  it("ouvre lystes.ai dans une nouvelle page", () => {
    render(
      <MemoryRouter>
        <AppelInnovation />
      </MemoryRouter>,
    );
    const lien = screen.getByRole("link", { name: /Découvrir nos innovations/ });
    expect(lien.getAttribute("href")).toBe("https://lystes.ai");
    expect(lien.getAttribute("target")).toBe("_blank");
    expect(lien.getAttribute("rel")).toContain("noopener");
  });
});
