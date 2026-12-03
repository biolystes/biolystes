/* 03/12/2026, JP : la vidéo Backstage de /meetup est la photo du menu « Services ».
   Le menu doit donc afficher une des trois vidéos de la carte Backstage, pas une image. */
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { GROUPES_MENU, MenuGroupe } from "@/components/MenuGroupes";

const services = GROUPES_MENU.find((g) => g.libelle === "Services");

describe("vidéo Backstage dans le menu Services", () => {
  it("le menu Services est marqué pour la vidéo Backstage", () => {
    expect(services?.backstage).toBe(true);
  });

  it("à l'ouverture, la photo du menu est une vidéo Backstage", () => {
    const { container } = render(
      <MemoryRouter>
        <MenuGroupe groupe={services!} light={false} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: /Services/ }));
    const videos = container.querySelectorAll("video");
    expect(videos.length).toBe(1);
    expect(videos[0].getAttribute("src")).toMatch(/backstage_[234]\.mp4/);
  });
});
