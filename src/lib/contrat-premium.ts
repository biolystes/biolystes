import { ABONNEMENT_DEMARRE_SITE, PACK_PREMIUM } from "@/data/offres";
import { PRESTATIONS_PREMIUM } from "@/data/offres-publiques";

/** Replace legacy commercial sections only for new Premium drafts. */
export function adapterContratPremium(template: string): string {
  const euros = (n: number) => n.toLocaleString("fr-FR") + " € TTC";
  const prestations = [
    "Tout le Pack IA : 8 designs de produits, logo, charte et packaging, site e-commerce avec SEO, livraisons automatisées et expert dédié",
    "Photographie IA, identité de marque, blog IA de 10 articles, feed Instagram IA et suite de solutions IA",
    "Chaque mois : articles rédigés par le journaliste IA sur les sujets demandés par le client",
    ...PRESTATIONS_PREMIUM,
  ];
  const echapper = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return template
    .replace(/(<h2[^>]*>ARTICLE 2[^<]*<\/h2>)[\s\S]*?(?=<h3[^>]*>Produits sélectionnés)/,
      `$1<ul>${prestations.map((s) => `<li>${echapper(s)}</li>`).join("")}</ul>`)
    .replace(/<p[^>]*>Le paiement des frais de mise en place[\s\S]*?<\/p>/,
      `<p>Total du Pack Premium : ${euros(PACK_PREMIUM.prix)}. Paiement en trois étapes : ${euros(PACK_PREMIUM.acompte)} à la validation de la sélection ; ${euros(PACK_PREMIUM.aReception)} à réception, seulement si les produits plaisent ; ${euros(PACK_PREMIUM.aLivraisonSite!)} à la livraison du site.</p><p>Abonnement : ${euros(PACK_PREMIUM.abonnement)} par mois, sans engagement. ${ABONNEMENT_DEMARRE_SITE}</p>`);
}