/* 07/12/2026, JP : la visite des étapes de /bio doit démarrer en pause —
   « par défaut ça doit être en pause ». Le bouton de lecture est seul juge :
   tant que rien ne tourne, il propose de reprendre. */
import { describe, it, expect, beforeAll } from "vitest";
import { render, screen } from "@testing-library/react";
import VisionEtagesBloc from "@lystes/features/solutions/VisionEtagesBloc";

beforeAll(() => {
  class Observateur {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  if (!("ResizeObserver" in globalThis)) {
    (globalThis as Record<string, unknown>).ResizeObserver = Observateur;
  }
  if (!("IntersectionObserver" in globalThis)) {
    (globalThis as Record<string, unknown>).IntersectionObserver = class extends Observateur {
      takeRecords() { return []; }
    };
  }
});

describe("la visite des étapes de /bio", () => {
  it("démarre en pause", async () => {
    render(<VisionEtagesBloc secteur="bio" />);
    const reprendre = await screen.findByRole("button", { name: "Reprendre la visite" });
    expect(reprendre).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mettre la visite en pause" })).toBeNull();
  });
});
