import { useOnboardingStore, PackType, PACKS } from "@/stores/onboardingStore";
import { CLES_OFFRES, PRESTATIONS_PREMIUM } from "@/data/offres-publiques";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeft, Check } from "lucide-react";

const FEATURES: Record<PackType, string[]> = {
  decouverte: [
    "4 échantillons personnalisés",
    "Logo + packaging (3 propositions)",
    "Photos IA professionnelles",
    "Support email",
  ],
  basic: [
    "1 ou 2 designs de produits personnalisés (2 au maximum)",
    "Aucun produit en plus : pour plus, le Pack Standard",
    "Boutique en ligne à votre nom",
    "Logo et identité visuelle",
    "Abonnement mensuel",
    "Sans engagement",
  ],
  /* Anciennes offres, plus proposées (21/10/2026) : gardées pour les clientes déjà signées. */
  solo: [
    "1 design de produit personnalisé",
    "Boutique en ligne à votre nom",
    "Logo et identité visuelle",
    "Abonnement mensuel",
    "Sans engagement",
  ],
  duo: [
    "2 designs de produits personnalisés",
    "Boutique en ligne à votre nom",
    "Logo et identité visuelle",
    "Abonnement mensuel",
    "Sans engagement",
  ],
  standard: [
    "Logo, charte et packaging",
    "4 designs de produits",
    "Contenu marketing clé en main",
    "Site e-commerce + SEO",
    "Expert dédié",
    "Abonnement mensuel",
    "Sans engagement",
  ],
  ia: [
    "Tout Standard +",
    "8 designs de produits",
    "Diagnostic IA Skin & Hair",
    "Agent conseil produit IA 24h/24",
    "Identité de marque : branding et logo",
    "Blog IA : 10 articles par notre journaliste IA",
    "Feed Instagram IA",
    "Un journaliste IA qui écrit chaque mois vos articles",
    "Notre suite de solutions IA",
    "Abonnement mensuel",
    "Sans engagement",
  ],
  premium: [...PRESTATIONS_PREMIUM],
};

export default function StepPack() {
  const { pack, setPack, setStep } = useOnboardingStore();

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-2 text-foreground">Votre pack</h1>
      <p className="text-muted-foreground mb-8">Choisissez la formule adaptée à votre projet.</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {CLES_OFFRES.map((key) => {
          const p = PACKS[key];
          const selected = pack === key;
          return (
            <button
              key={key}
              onClick={() => setPack(key)}
              className={`p-5 rounded-2xl border-2 text-left transition-all ${
                selected
                  ? "border-foreground bg-foreground/5"
                  : "border-border hover:border-foreground/30"
              }`}
            >
              <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">{p.label}</div>
              {/* Aucun prix affiché (décision du 12/10/2026) : le tarif se présente en rendez-vous. */}
              <div className="space-y-1.5 mt-3">
                {FEATURES[key].map((f) => (
                  <div key={f} className="flex items-start gap-1.5 text-xs">
                    <Check className="w-3.5 h-3.5 mt-0.5 text-foreground shrink-0" />
                    <span className="text-muted-foreground">{f}</span>
                  </div>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {pack === "premium" && <p className="mb-6 text-muted-foreground">Le nombre de produits, l’abonnement et l’échéancier Premium seront confirmés en rendez-vous avant toute signature.</p>}
      <div className="flex gap-3">
        <Button variant="outline" onClick={() => setStep(2)} size="lg">
          <ArrowLeft className="w-4 h-4 mr-2" /> Retour
        </Button>
        <Button onClick={() => pack === "premium" ? window.open("https://biolystes.pro/rdv", "_blank", "noopener,noreferrer") : setStep(4)} className="flex-1" size="lg">
          {pack === "premium" ? "Prendre rendez-vous" : "Continuer"} <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
