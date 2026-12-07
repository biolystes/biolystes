/* 07/12/2026, JP : « Agents IA » du menu « Solutions » doit ouvrir lystes.ai
   dans une nouvelle page, et non la page /agents-ia du site. */
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { GROUPES_MENU, LienEntree, MenuGroupe } from "@/components/MenuGroupes";

const solutions = GROUPES_MENU.find((g) => g.libelle === "Solutions");
const agents = solutions?.entrees.find((e) => e.libelle === "Agents IA");

describe("« Agents IA » du menu Solutions", () => {
  it("renvoie vers lystes.ai, pas vers la page du site", () => {
    expect(agents?.to).toBe("https://lystes.ai");
  });

  it("aucune entrée de menu ne mène plus à /agents-ia", () => {
    const adresses = GROUPES_MENU.flatMap((g) => g.entrees.map((e) => e.to));
    expect(adresses).not.toContain("/agents-ia");
  });

  it("à l'ouverture du menu, le lien s'ouvre dans une nouvelle page", () => {
    render(
      <MemoryRouter>
        <MenuGroupe groupe={solutions!} light={false} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: /Solutions/ }));
    const lien = screen.getByRole("link", { name: /Agents IA/ });
    expect(lien.getAttribute("href")).toBe("https://lystes.ai");
    expect(lien.getAttribute("target")).toBe("_blank");
    expect(lien.getAttribute("rel")).toContain("noopener");
  });

  it("une adresse courte reste un lien interne, sans nouvel onglet", () => {
    const { container } = render(
      <MemoryRouter>
        <LienEntree to="/innovation">Innovation</LienEntree>
      </MemoryRouter>,
    );
    const lien = container.querySelector("a")!;
    expect(lien.getAttribute("href")).toBe("/innovation");
    expect(lien.getAttribute("target")).toBeNull();
  });
});
