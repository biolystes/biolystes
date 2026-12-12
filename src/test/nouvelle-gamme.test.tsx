import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CLES_OFFRES, PRESTATIONS_PREMIUM } from "@/data/offres-publiques";
import { useOnboardingStore, PACKS } from "@/stores/onboardingStore";
import StepPack from "@/components/onboarding/StepPack";
import StepContract from "@/components/onboarding/StepContract";
import StepPayment from "@/components/onboarding/StepPayment";
import { SYSTEM_PROMPT } from "../../supabase/functions/biolystes-chat/system-prompt";
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: vi.fn(() => { throw new Error("Aucun contrat Premium automatique"); }) } }));

describe("Nouvelle gamme approuvée", () => {
  beforeEach(() => useOnboardingStore.setState({ pack: "standard", currentStep: 3, contractSigned: false }));
  it("retire les anciennes offres de la sélection et démarre sur Standard", () => {
    expect(CLES_OFFRES).toEqual(["standard", "ia", "premium"]);
    render(<StepPack />);
    const cartes = screen.getAllByRole("button").filter((b) => b.querySelector(".uppercase"));
    expect(cartes).toHaveLength(3);
    expect(useOnboardingStore.getState().pack).toBe("standard");
    for (const ancien of ["Basic", "Design", "Découverte", "Solo", "Duo"]) expect(screen.queryByText(ancien, { exact: true })).not.toBeInTheDocument();
  });
  it("Premium inclut les six prestations validées", () => {
    expect(PRESTATIONS_PREMIUM).toEqual([
      "4 articles publiés dans nos magazines", "5 000 followers sur les réseaux sociaux",
      "Accès à notre plateforme et à notre suite d’outils", "Plateforme de gestion des avis",
      "Multilink pour centraliser vos liens", "Blog intégré avec 10 articles",
    ]);
    expect(PACKS.premium.setup_price).toBe(3999);
    expect(PACKS.premium.monthly_price).toBeNull();
    expect(PACKS.ia.monthly_price).toBe(99);
  });
  it("Premium conduit au rendez-vous sans avancer à la signature", () => {
    const ouvrir = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<StepPack />);
    fireEvent.click(screen.getByText("Premium", { exact: true }).closest("button")!);
    fireEvent.click(screen.getByRole("button", { name: "Prendre rendez-vous" }));
    expect(ouvrir).toHaveBeenCalledWith("https://biolystes.pro/rdv", "_blank", "noopener,noreferrer");
    expect(useOnboardingStore.getState().currentStep).toBe(3);
    ouvrir.mockRestore();
  });
  it("ne génère pas un contrat Premium avec des conditions inconnues", () => {
    useOnboardingStore.setState({ pack: "premium" });
    render(<StepContract />);
    expect(screen.getByRole("button", { name: "Prendre rendez-vous" })).toBeInTheDocument();
  });
  it("ne propose pas de payer Premium avant confirmation", () => {
    useOnboardingStore.setState({ pack: "premium", contractSigned: true });
    render(<StepPayment />);
    expect(screen.getByRole("button", { name: "Prendre rendez-vous" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Payer/ })).not.toBeInTheDocument();
  });
  it("l’assistant recommande les trois offres, sans tarifs ni acquisition inventée", () => {
    expect(SYSTEM_PROMPT).toContain("uniquement Standard, IA et Premium");
    expect(SYSTEM_PROMPT).not.toMatch(/###.*(?:PACK COSMÉTIQUE BASIC|OFFRE SANS SITE)/);
    expect(SYSTEM_PROMPT).toContain("Ne pas annoncer de délai, de méthode d’acquisition des followers ou de garantie de ventes");
    expect(SYSTEM_PROMPT).not.toMatch(/\d\s?€|€\s?\d/);
  });
});
