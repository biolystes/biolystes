import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CLES_OFFRES, PRESTATIONS_PREMIUM } from "@/data/offres-publiques";
import { useOnboardingStore, PACKS } from "@/stores/onboardingStore";
import StepPack from "@/components/onboarding/StepPack";
import StepContract from "@/components/onboarding/StepContract";
import { PACK_PREMIUM } from "@/data/offres";
import { adapterContratPremium } from "@/lib/contrat-premium";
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
    expect(PACKS.premium.monthly_price).toBe(99);
    expect(PACK_PREMIUM.produits).toBe(8);
    expect(PACKS.ia.monthly_price).toBe(99);
  });
  it("Premium peut continuer vers le contrat", () => {
    render(<StepPack />);
    fireEvent.click(screen.getByText("Premium", { exact: true }).closest("button")!);
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
    expect(useOnboardingStore.getState().currentStep).toBe(4);
  });
  it("remplace les anciennes prestations et paiements dans un nouveau contrat Premium", () => {
    const html = adapterContratPremium('<h2>ARTICLE 2 — PRESTATIONS</h2><p>Pack Découverte et Pack Agence</p><h3>Produits sélectionnés par le Client :</h3><div>{produits_selectionnes}</div><h2>ARTICLE 3 — TARIFS</h2><p>Le paiement des frais de mise en place est exigible à la signature. Le paiement en 2 fois est disponible.</p>');
    const texte = html.replace(/[\u00a0\u202f]/g, " ");
    expect(texte).toContain("8 designs de produits");
    for (const t of PRESTATIONS_PREMIUM) expect(html).toContain(t);
    for (const montant of ["3 999 € TTC", "299 € TTC", "1 201 € TTC", "2 499 € TTC", "99 € TTC par mois"]) expect(texte).toContain(montant);
    expect(html).not.toMatch(/Pack Découverte|Pack Agence|en 2 fois|exigible à la signature/);
    expect(html).toContain("{produits_selectionnes}");
  });
  it("Premium ne peut pas payer sans signature", () => {
    useOnboardingStore.setState({ pack: "premium", contractSigned: false });
    render(<StepPayment />);
    expect(screen.getByRole("button", { name: "Retour au contrat" })).toBeInTheDocument();
  });
  it("présente les versements Premium et ouvre un rendez-vous sans prétendre débiter", () => {
    useOnboardingStore.setState({ pack: "premium", contractSigned: true });
    const ouvrir = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<StepPayment />);
    fireEvent.click(screen.getByRole("button", { name: "Prendre rendez-vous pour le paiement" }));
    expect(ouvrir).toHaveBeenCalledWith("https://biolystes.pro/rdv", "_blank");
    expect(document.body.textContent).toContain("aucun débit n’est effectué ici");
    ouvrir.mockRestore();
  });
  it("l’assistant recommande les trois offres, sans tarifs ni acquisition inventée", () => {
    expect(SYSTEM_PROMPT).toContain("uniquement Standard, IA et Premium");
    expect(SYSTEM_PROMPT).not.toMatch(/###.*(?:PACK COSMÉTIQUE BASIC|OFFRE SANS SITE)/);
    expect(SYSTEM_PROMPT).toContain("Ne pas annoncer de délai, de méthode d’acquisition des followers ou de garantie de ventes");
    expect(SYSTEM_PROMPT).not.toMatch(/\d\s?€|€\s?\d/);
  });
});
