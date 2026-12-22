/* Tarifs du catalogue : prix HT, disponibilité et paliers de quantité propres à
   chaque référence (JP, 22/12/2026). Fichier identique dans biolystes.pro et
   biolystes.com (recopié par scripts/sync-catalogue-pro.mjs) : modifier la
   version de biolystes.pro, jamais la copie.

   Les tarifs figés dans le site servent de base ; useTarifs() lit ensuite la
   dernière moisson publiée par le serveur. Illisible, incomplète ou plus
   ancienne : on garde ceux du site. */
import { useEffect, useMemo, useState } from "react";

export type Seuil = readonly [quantite: number, remise: number];
export interface TarifProduit { ht: number; statut: string; grille?: string; des?: number }
export interface Tarifs {
  moisson: string;
  grilles: Record<string, readonly Seuil[]>;
  produits: Record<string, TarifProduit>;
}
export interface Palier { min: number; max: number | null; remise: number; prix: number }
export interface OffreGros { prix: number; des: number; paliers: Palier[] }

interface ProduitTarife {
  code?: string;
  status?: string;
  prix_ht: number | null;
  prix_conseilles: { milieu: number; bio: number; luxe: number } | null;
  statut_labo?: "actif" | "COMING_SOON" | "OUT_OF_STOCK";
}

const ADRESSE = "https://raw.githubusercontent.com/biolystes/biolystes/tarifs-catalogue/tarifs-catalogue.json";
const STATUTS = ["actif", "COMING_SOON", "OUT_OF_STOCK"];
const ESPACE = "\u00a0";

const centimes = (x: number) => Math.round((x + 1e-9) * 100) / 100;
/** Prix affiché : HT, ou TTC à 20 % quand le bouton « TVA » du catalogue est allumé. */
export const avecTva = (ht: number, tva: boolean) => (tva ? centimes(ht * 1.2) : ht);
export const euros = (n: number) => n.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?=,))/g, ESPACE) + ESPACE + "€";
export const nombre = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ESPACE);
export const pourcent = (r: number) => String(Math.round(r * 1000) / 10).replace(".", ",") + ESPACE + "%";

/** Des tarifs complets et cohérents, sinon on ne s'en sert pas. */
export function tarifsValides(t: unknown): t is Tarifs {
  const x = t as Tarifs;
  if (!x || typeof x !== "object" || !/^\d{4}-\d{2}-\d{2}$/.test(x.moisson ?? "") || !x.grilles || !x.produits) return false;
  const produits = Object.values(x.produits);
  const grilleSaine = (g: readonly Seuil[]) =>
    Array.isArray(g) && g.length > 0 && g.every(([q, r], i) => q > 1 && r > 0 && r < 0.9 && (i === 0 || q > g[i - 1][0]));
  const produitSain = (p: TarifProduit) =>
    p.ht > 0 && STATUTS.includes(p.statut) && (!p.grille || (x.grilles[p.grille] ?? []).some(([q]) => q === p.des));
  return produits.length >= 150 && Object.values(x.grilles).every(grilleSaine) && produits.every(produitSain);
}

/** Les produits avec le prix et la disponibilité de ces tarifs. Un produit retiré ou sans code ne change pas. */
export function appliquerTarifs<T extends ProduitTarife>(liste: readonly T[], tarifs: Tarifs): T[] {
  return liste.map((p) => {
    const t = p.code ? tarifs.produits[p.code] : undefined;
    if (!t || p.status === "retired" || p.prix_ht == null) return p;
    if (t.ht === p.prix_ht && t.statut === p.statut_labo) return p;
    const k = t.ht / p.prix_ht;
    const c = p.prix_conseilles;
    return {
      ...p,
      prix_ht: t.ht,
      statut_labo: t.statut as T["statut_labo"],
      prix_conseilles: c && k !== 1 ? { milieu: Math.round(c.milieu * k), bio: Math.round(c.bio * k), luxe: Math.round(c.luxe * k) } : c,
    };
  });
}

/** Prix de gros mis en avant, avec sa quantité, et tous les paliers de la référence. Null sans grille. */
export function offreGros(p: ProduitTarife, tarifs: Tarifs): OffreGros | null {
  const t = p.code ? tarifs.produits[p.code] : undefined;
  if (!t?.grille || p.prix_ht == null || p.status === "retired") return null;
  const ht = p.prix_ht;
  const grille: Seuil[] = [[1, 0], ...tarifs.grilles[t.grille]];
  const paliers = grille.map(([min, remise], i) => ({
    min,
    max: grille[i + 1] ? grille[i + 1][0] - 1 : null,
    remise,
    prix: centimes(ht * (1 - remise)),
  }));
  const vitrine = paliers.find((x) => x.min === t.des);
  return vitrine ? { prix: vitrine.prix, des: vitrine.min, paliers } : null;
}

/** « 25 à 49 », ou « 10 000 et plus » pour le dernier palier. */
export const quantitePalier = (p: Palier) => (p.max == null ? `${nombre(p.min)} et plus` : `${nombre(p.min)} à ${nombre(p.max)}`);

/** Économie totale à la première quantité du palier, sur le prix unitaire arrondi au centime. */
export const economies = (p: Palier, prixNormal: number) => centimes(p.min * (prixNormal - p.prix));

/** Tarifs du site, remplacés par la dernière moisson publiée dès qu'elle est lue. */
export function useTarifs(base: Tarifs): Tarifs {
  const [tarifs, setTarifs] = useState(base);
  useEffect(() => {
    if (import.meta.env.MODE === "test") return; // les tests jugent les tarifs du site, jamais le réseau
    const arret = new AbortController();
    const delai = setTimeout(() => arret.abort(), 6000);
    fetch(ADRESSE, { signal: arret.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((t) => {
        if (tarifsValides(t) && t.moisson >= base.moisson) setTarifs(t);
      })
      .catch(() => {
        /* hors ligne : tarifs du site */
      })
      .finally(() => clearTimeout(delai));
    return () => {
      clearTimeout(delai);
      arret.abort();
    };
  }, [base]);
  return tarifs;
}

/** Liste de produits à jour des derniers tarifs. */
export function useProduitsTarifes<T extends ProduitTarife>(liste: readonly T[], tarifs: Tarifs): T[] {
  return useMemo(() => appliquerTarifs(liste, tarifs), [liste, tarifs]);
}
