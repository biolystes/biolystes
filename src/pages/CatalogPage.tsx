/* /catalogue (JP, 14/10/2026) : exactement le catalogue de biolystes.pro.

   Repris de src/pages/CataloguePage.tsx de biolystes/commandcenterbiolystes
   (PR #14 et #15) : même recherche, mêmes catégories avec leurs compteurs,
   mêmes cartes gris pierre (#f3f4f5), sans aucun prix (prix uniquement sur /tarifs), même panneau de fiche
   avec la composition INCI. Les données ne sont pas réécrites : elles sont
   recopiées par scripts/sync-catalogue-pro.mjs dans src/data/catalogue-pro/,
   et src/test/catalogue-pro.test.ts échoue si les deux catalogues divergent.

   Ce qui diffère de biolystes.pro, et pourquoi :
   - pas d'onglet « Nos Offres » ni de prix de packs : les packs sont sur /tarifs ;
   - pas des boutons du back-office (« Nettoyer tout », « Générer et
     appliquer ») : ils écrivent dans la base de biolystes.pro ;
   - les photos approuvées sont celles de biolystes.pro, figées à la
     synchronisation (images-approuvees.json) au lieu d'être lues en direct ;
   - le cadre (en-tête, pied de page, titre Entete) et les couleurs sont ceux
     de biolystes.com : fond blanc, cartes #f3f4f5, noir ; le violet de
     « Bientôt disponible » passe au noir ;
   - le panneau prend toute la largeur sous 420 px, et passe au-dessus de
     l'en-tête du site (z-index 9999999) ;
   - noms de produits en text-wrap: balance, deux derniers mots liés
     (sansMotSeul, repris de biolystes.pro) : jamais un mot seul en fin de ligne ;
   - le lien « Voir sur Biolystes.com » (on y est déjà) devient
     « Prendre rendez-vous ».

   Repris aussi de la PR #40 de biolystes.pro : badge noir « Nouveau » pendant
   60 jours (estNouveau), nouveautés en tête dans toutes les catégories
   (nouveautesDabord), pastille « Nouveautés » avant les catégories, compteur
   NOMBRE_PRODUITS_CATALOGUE (fiches cosmétiques en ligne), photo refusée au
   contrôle (image_a_refaire) remplacée par « Image à venir ».

   Repris de la PR #41 de biolystes.pro : un seul chiffre. L'en-tête, la
   pastille « Tous les produits » et le compteur de liste donnent le même
   nombre, NOMBRE_PRODUITS_COMMANDABLES (compléments alimentaires compris) ;
   chaque catégorie suit la même règle (compterCommandables). Les produits
   retirés restent visibles, en fin de liste (ordreCatalogue), marqués
   « Non commandable », et ne sont comptés nulle part.

   Repris de la PR #42 de biolystes.pro (JP, 15/10/2026) : statut de chaque
   fiche chez le laboratoire (statut_labo, recopié de la moisson). Un produit
   pas encore sorti porte « Bientôt disponible », une rupture « Rupture »
   (pastille blanche, texte noir, en bas à gauche de la photo), jamais
   « Nouveau » ; ils passent après les produits disponibles et la fiche dit
   « non commandable pour le moment ». Le compteur de liste dit ce qui
   s'affiche sans être commandable (« 0 produit · 6 bientôt disponibles »).
   Sous 768 px, les pastilles de catégories tiennent sur une ligne qui défile,
   sans barre ni accroche, de 16 px du bord à 16 px du bord ; la pastille
   active est ramenée à l'écran.

   Le nom du laboratoire ne figure nulle part : les adresses d'images passent
   par citeLeFournisseur (src/lib/fournisseur-masque.ts). */
import { etiquettesCarte } from "@/lib/etiquettes-carte";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Search, Star, CalendarDays } from "lucide-react";
import { citeLeFournisseur } from "@/lib/fournisseur-masque";
import { sansMotSeul } from "@/lib/sans-mot-seul";
import {
  PRODUCTS, MENTION_IMAGE_A_VENIR, MENTION_RETIRE, MENTION_NOUVEAU,
  estNouveau, ordreCatalogue, compterCommandables, mentionStatutLabo,
} from "@/data/catalogue-pro/products";
import cleanImageEntries from "@/data/catalogue-pro/clean-image-map.json";
import imagesApprouvees from "@/data/catalogue-pro/images-approuvees.json";
import { CTA_URL } from "./pied/elements";
import { badgeDisponibilite } from "@/data/disponibilite";
import { CATEGORIES_VISIBLES, PRODUITS_VISIBLES as PRODUITS_VISIBLES_SITE } from "@/data/masquage-catalogue";
import tarifsSite from "@/data/catalogue-pro/tarifs-catalogue.json";
import { avecTva, offreGros, useProduitsTarifes, useTarifs, type Tarifs } from "@/lib/tarifs-catalogue";
import { BlocPrix, PastilleGros, Tva } from "@/components/catalogue/PrixGros";
import { INTRO_K_BEAUTY } from "@/data/k-beauty";
import { slugOrigine, SUFFIXE_NOM_K_BEAUTY } from "@/data/k-beauty-copies";
import NouveauSiteBanner from "@/components/NouveauSiteBanner";
import BarreFiltresCatalogue from "@/components/BarreFiltresCatalogue";
import {
  CATEGORIES_FILTRE, correspond, libelleCategorie, seuleKBeauty, trierRituel, optionsFiltres, selectionVide, trier,
  type CleFiltre, type Selection, type Tri,
} from "@/lib/filtres-catalogue";

const LABEL_CATEGORIE: Record<string, string> = {
  "soins-du-visage": "Soins du visage",
  "soins-du-corps": "Soins du corps",
  "soins-du-cheveu": "Soins du cheveu",
  bougies: "Bougies",
  "collection-box": "Collection",
  maquillage: "Maquillage",
  supplements: "Compléments alimentaires",
};

/** Pastille « Nouveau » : même facture que les tags du catalogue (fond noir, texte blanc, capitales). */
const BadgeNouveau = ({ grand = false }: { grand?: boolean }) => (
  <span
    data-badge-nouveau
    className={`inline-flex items-center rounded-lg font-bold uppercase whitespace-nowrap ${grand ? "px-2 py-1 text-[10px] tracking-[0.5px]" : "px-2 py-0.5 text-[9px] tracking-[0.4px]"}`}
    style={{ background: "rgb(29,29,31)", color: "#ffffff" }}
  >
    {MENTION_NOUVEAU}
  </span>
);

/** Pastille « Bientôt disponible » ou « Rupture » : même facture que « Nouveau », en négatif (fond blanc, texte noir). */
const BadgeStatut = ({ texte, grand = false }: { texte: string; grand?: boolean }) => (
  <span
    data-badge-statut
    className={`inline-flex items-center rounded-lg font-bold uppercase whitespace-nowrap ${grand ? "px-2 py-1 text-[10px] tracking-[0.5px]" : "px-2 py-0.5 text-[9px] tracking-[0.4px]"}`}
    style={{ background: "#ffffff", color: "rgb(29,29,31)", boxShadow: "inset 0 0 0 1px rgba(29,29,31,0.18)" }}
  >
    {texte}
  </span>
);

// Slug-keyed clean image map from JSON
const CLEAN_IMAGE_BY_SLUG: Record<string, string> = cleanImageEntries as unknown as Record<string, string>;
/* Les photos « approved » de biolystes.pro (table clean_product_images). */
const APPROVED_CLEAN_IMAGES: Record<string, { url: string; version: string }> = imagesApprouvees;

const isGeneratedProductImageUrl = (url: string) =>
  url.includes("/storage/v1/object/public/product-images/clean") ||
  url.includes("/storage/v1/object/public/product-images/clean-products");

const withImageVersion = (url: string, version: string) => {
  if (!isGeneratedProductImageUrl(url)) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}v=${encodeURIComponent(version)}`;
};

/* Même ordre que biolystes.pro : photo refusée = rien, photo approuvée, photo de products.ts,
   carte JSON, sinon rien (« Image à venir »). */
export function getProductImage(product: typeof PRODUCTS[0]): string {
  // Photo refusée au contrôle visuel : « Image à venir », quelle que soit l'image approuvée.
  if (product.image_a_refaire) return "/placeholder.svg";
  const approved = APPROVED_CLEAN_IMAGES[slugOrigine(product)];
  if (approved && !citeLeFournisseur(approved.url)) return withImageVersion(approved.url, approved.version);
  if (product.image && !citeLeFournisseur(product.image)) return product.image;
  const jsonClean = CLEAN_IMAGE_BY_SLUG[slugOrigine(product)];
  if (jsonClean && !citeLeFournisseur(jsonClean)) return jsonClean;
  return "/placeholder.svg";
}

/* Description de carte sur deux lignes, coupée à la fin d'un mot entier (JP, 27/10/2026 :
   « obtenir un tei… » coupait au milieu d'un mot). On cherche le plus grand nombre de
   mots qui tient dans deux lignes à la largeur réelle de la carte, puis « … ». */
function DescriptionCoupee({ texte }: { texte: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [affiche, setAffiche] = useState(texte);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !el.parentElement) return;
    const mots = texte.trim().split(/\s+/);
    let largeur = 0;
    const ajuste = () => {
      largeur = el.clientWidth;
      if (!largeur) return;
      // Mesure sur une copie hors écran : le texte affiché reste sous le contrôle de React.
      const sonde = document.createElement("p");
      sonde.className = el.className;
      sonde.style.cssText = `position:absolute;visibility:hidden;max-height:none;overflow:visible;width:${largeur}px`;
      el.parentElement!.appendChild(sonde);
      const tient = (n: number) => {
        sonde.textContent = n >= mots.length ? texte : mots.slice(0, n).join(" ") + "…";
        return sonde.scrollHeight <= 31;
      };
      let res = texte;
      if (!tient(mots.length)) {
        let bas = 1, haut = mots.length - 1;
        while (bas < haut) {
          const mi = Math.ceil((bas + haut) / 2);
          if (tient(mi)) bas = mi; else haut = mi - 1;
        }
        res = mots.slice(0, bas).join(" ").replace(/[,;:.\-–]+$/, "") + "…";
      }
      sonde.remove();
      setAffiche(res);
    };
    ajuste();
    if (typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver(() => { if (el.clientWidth !== largeur) ajuste(); });
    obs.observe(el);
    return () => obs.disconnect();
  }, [texte]);

  return (
    <p ref={ref} className="text-[10px] leading-[15px] overflow-hidden max-h-[30px] [overflow-wrap:normal] [hyphens:none]" style={{ color: "#666666" }} data-description-carte>
      {affiche}
    </p>
  );
}

/* `sansPrix` (/nouveautes et /nos-soins, adresses cachées pour les prospectes) :
   exactement le même catalogue, mais aucune mention de prix nulle part (« Prix
   sur devis » retiré des cartes et de la fiche). /catalogue ne passe jamais cette
   option. Depuis le 27/10/2026 (JP), aucune page n'a d'en-tête au-dessus :
   la page commence par la barre de filtres, puis le titre de la catégorie active. */
/* Prix HT affichés sur /catalogue (derrière le mot de passe) : JP, 29/10/2026,
   « rends visible les prix » après le message de Maison Lynéor (« quand tu rentres
   dans les produits existants, il n'y a plus les prix »). JP, 22/12/2026 : prix HT
   seulement, prix de gros en avant avec sa quantité, jauge par quantité dans la fiche. */
const euros = (n: number) => n.toFixed(2).replace(".", ",") + " €";

export default function CatalogPage({ sansPrix = false }: { sansPrix?: boolean }) {
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState<Selection>(selectionVide);
  const [tri, setTri] = useState<Tri>("nouveautes");
  const [tva, setTva] = useState(false); // prix HT par défaut ; le bouton « TVA » les passe en TTC
  // Fiche ouverte sur son propre slug : /catalogue?produit=<slug> (copies K-beauty comprises).
  // Prix HT, disponibilités et paliers de la dernière moisson publiée (JP, 22/12/2026).
  const tarifs = useTarifs(tarifsSite as unknown as Tarifs);
  const PRODUITS_VISIBLES = useProduitsTarifes(PRODUITS_VISIBLES_SITE, tarifs);
  const [produitChoisi, setSelectedProductEtat] = useState<typeof PRODUCTS[0] | null>(() => {
    const s = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("produit") : null;
    return (s && PRODUITS_VISIBLES.find((p) => p.slug === s)) || null;
  });
  const selectedProduct = produitChoisi && (PRODUITS_VISIBLES.find((p) => p.slug === produitChoisi.slug) ?? produitChoisi);
  const setSelectedProduct = (p: typeof PRODUCTS[0] | null) => {
    setSelectedProductEtat(p);
    const u = new URL(window.location.href);
    if (p) u.searchParams.set("produit", p.slug); else u.searchParams.delete("produit");
    window.history.replaceState(window.history.state, "", u.toString());
  };
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const options = useMemo(() => optionsFiltres(PRODUITS_VISIBLES), [PRODUITS_VISIBLES]);

  /* Une photo de NOS produits par catégorie, pour la grille du filtre « Catégorie » :
     le premier produit disponible de la catégorie qui a une vraie photo. */
  const imagesCategories = useMemo(() => {
    const photo = (liste: typeof PRODUITS_VISIBLES, pris: Set<string>) => {
      const p = trier(liste, "nouveautes").find((x) => x.status !== "retired" && !x.image_a_venir && getProductImage(x) !== "/placeholder.svg" && !pris.has(getProductImage(x)));
      if (!p) return "";
      pris.add(getProductImage(p));
      return getProductImage(p);
    };
    // Une photo différente par catégorie ; « Tous les produits » prend une photo qu'aucune catégorie n'utilise.
    const pris = new Set<string>();
    const out: Record<string, string> = {};
    for (const c of CATEGORIES_FILTRE) if (c.id !== "all") out[c.id] = photo(PRODUITS_VISIBLES.filter((x) => x.categorie === c.id), pris);
    out.all = photo(PRODUITS_VISIBLES.filter((x) => x.categorie !== "supplements"), pris);
    return out;
  }, [PRODUITS_VISIBLES]);
  const nombresCategories = useMemo(() => {
    const out: Record<string, number> = { all: compterCommandables(PRODUITS_VISIBLES) };
    for (const c of CATEGORIES_FILTRE) if (c.id !== "all") out[c.id] = compterCommandables(PRODUITS_VISIBLES.filter((x) => x.categorie === c.id));
    return out;
  }, [PRODUITS_VISIBLES]);

  const basculer = (cle: CleFiltre, valeur: string) =>
    setSelection((prev) => {
      const set = new Set(prev[cle]);
      if (set.has(valeur)) set.delete(valeur); else set.add(valeur);
      return { ...prev, [cle]: set };
    });
  const choisirCategorie = (id: string | null) => setSelection((prev) => ({ ...prev, categorie: new Set(id ? [id] : []) }));
  const toutesLesValeurs = (cle: Exclude<CleFiltre, "categorie">) => setSelection((prev) => ({ ...prev, [cle]: new Set() }));

  // Titre au-dessus des cartes : la catégorie active.
  const titreListe = selection.categorie.size === 1 ? libelleCategorie([...selection.categorie][0]) : "Tous les produits";

  // Nouveautés en tête par défaut (ou A à Z), produits retirés en fin de liste.
  const filtered = useMemo(() => {
    const liste = PRODUITS_VISIBLES.filter((p) => {
      const matchSearch =
        !search ||
        p.nom.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase());
      return correspond(p, selection) && matchSearch;
    });
    // « Inspiré K-beauty » seule : ordre du rituel.
    return seuleKBeauty(selection) ? trierRituel(liste) : trier(liste, tri);
  }, [search, selection, tri, PRODUITS_VISIBLES]);

  // Un seul nombre de produits sur la page : les commandables (compléments compris, retirés exclus).
  const nombreAffiche = compterCommandables(filtered);
  // Ce qui s'affiche sans être commandable, dit à côté du compteur : « 0 produit » sous six cartes se lisait comme une recherche vide.
  const horsCommande = [
    { n: filtered.filter((p) => p.statut_labo === "COMING_SOON").length, un: "bientôt disponible", plusieurs: "bientôt disponibles" },
    { n: filtered.filter((p) => p.statut_labo === "OUT_OF_STOCK").length, un: "en rupture", plusieurs: "en rupture" },
    { n: filtered.filter((p) => p.status === "retired").length, un: "retiré", plusieurs: "retirés" },
  ].filter((x) => x.n > 0);

  const toggleFav = (slug: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  return (
    <Tva.Provider value={tva}>
    <section className="bg-background pb-16 md:pb-20 pt-6 md:pt-8">
      <div className="max-w-7xl mx-auto px-4 md:px-8 space-y-5">
        <NouveauSiteBanner />

        <div className="flex flex-col gap-3">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Rechercher un produit..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl text-sm text-foreground placeholder:text-muted-foreground outline-none border-0 focus:ring-1 focus:ring-black/20"
              style={{ background: "#f3f4f5" }}
            />
          </div>
          <BarreFiltresCatalogue
            options={options}
            selection={selection}
            imagesCategories={imagesCategories}
            nombresCategories={nombresCategories}
            onBascule={basculer}
            onCategorie={choisirCategorie}
            onToutes={toutesLesValeurs}
            onVider={() => setSelection(selectionVide())}
            tri={tri}
            onTri={setTri}
            nombreResultats={nombreAffiche}
            tva={tva}
            onTva={sansPrix ? undefined : setTva}
          />
        </div>

        <h2 className="text-2xl md:text-[28px] leading-tight text-foreground" data-titre-liste>{titreListe}</h2>
        {seuleKBeauty(selection) && (
          <p className="text-[12px] leading-[1.65] -mt-2" style={{ color: "#666666" }} data-intro-k-beauty>{INTRO_K_BEAUTY}</p>
        )}

        {/* Compteur gardé pour les lecteurs d'écran et les tests, invisible à l'écran (JP, 27/10/2026 : pas de « 269 produits · 22 bientôt… » devant les prospectes). */}
        <p className="sr-only">
          <span data-testid="nombre-produits">{nombreAffiche} produit{nombreAffiche > 1 ? "s" : ""}</span>
          {horsCommande.map((x) => (
            <span key={x.un}>{` · ${x.n} ${x.n > 1 ? x.plusieurs : x.un}`}</span>
          ))}
        </p>

        <div className="catalogue-products-grid grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filtered.map((product) => (
            <div
              key={product.slug}
              data-produit={product.slug}
              data-statut-labo={product.statut_labo ?? undefined}
              onClick={() => setSelectedProduct(product)}
              className="flex flex-col cursor-pointer rounded-[20px] overflow-hidden transition-shadow hover:ring-1 hover:ring-black/20"
              style={{ background: "#f3f4f5" }}
            >
              <div className="relative w-full aspect-square overflow-hidden flex items-center justify-center" style={{ background: "#f3f4f5" }}>
                {/* Statut en bas à gauche de la photo : en haut, il passerait sous le bouton favori à 375 px. */}
                <div className="absolute bottom-3 left-2.5 sm:left-[18px] z-20 flex flex-col items-start gap-1">
                  {badgeDisponibilite(product) && <BadgeStatut texte={badgeDisponibilite(product)!} />}
                  <span data-badge-categorie className="px-[7px] sm:px-[9px] py-[3px] rounded-full text-[8px] font-bold uppercase tracking-[0.2px] sm:tracking-[0.4px] whitespace-nowrap" style={{ background: "rgb(29,29,31)", color: "#ffffff" }}>
                    {LABEL_CATEGORIE[product.categorie] || product.categorie}
                  </span>
                </div>
                {product.status === "retired" && (
                  <div className="absolute top-3 left-3 z-20 px-2 py-0.5 rounded-lg text-[9px] font-bold tracking-wide bg-foreground text-background">
                    Retiré
                  </div>
                )}
                {!product.status && (estNouveau(product) || product.volume) && (
                  <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1">
                    {estNouveau(product) && <BadgeNouveau />}
                    {product.volume && (
                      <div
                        className="px-2 py-0.5 rounded-lg text-[9px] font-bold tracking-wide"
                        style={{ background: "rgba(255,255,255,0.7)", backdropFilter: "blur(8px)", color: "#666666" }}
                      >
                        {product.volume}
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={(e) => toggleFav(product.slug, e)}
                  aria-label="Favori"
                  className="absolute top-2.5 right-2.5 z-10 w-[26px] h-[26px] rounded-lg flex items-center justify-center transition-colors"
                  style={{ border: "2px solid rgba(0,0,0,0.15)", background: "rgba(255,255,255,0.7)", backdropFilter: "blur(6px)" }}
                >
                  <Star
                    className="w-3 h-3"
                    style={{ color: favorites.has(product.slug) ? "#4b5357" : "#666666" }}
                    fill={favorites.has(product.slug) ? "#4b5357" : "none"}
                  />
                </button>

                {product.image_a_venir && getProductImage(product) === "/placeholder.svg" ? (
                  <span className="text-[11px] font-semibold uppercase tracking-[0.4px] text-muted-foreground">{MENTION_IMAGE_A_VENIR}</span>
                ) : (
                  <img
                    src={getProductImage(product)}
                    alt={product.nom}
                    loading="lazy"
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                  />
                )}
              </div>

              <div className="px-2.5 sm:px-[18px] pt-4 pb-[18px] flex flex-col gap-2 flex-1">
                <h3 className={`text-[11px] font-bold uppercase tracking-[0.3px] leading-[1.4] min-h-[30px] ${slugOrigine(product) === product.slug ? "line-clamp-2" : ""}`} style={{ color: "rgb(29,29,31)", textWrap: "balance" }}>
                  {slugOrigine(product) !== product.slug ? (
                    <>
                      <span className="line-clamp-2 min-h-[30px]">{sansMotSeul(product.nom.slice(0, -SUFFIXE_NOM_K_BEAUTY.length))}</span>
                      <span data-suffixe-k-beauty className="block whitespace-nowrap -mx-[14px] text-center">{SUFFIXE_NOM_K_BEAUTY.trim()}</span>
                    </>
                  ) : sansMotSeul(product.nom)}
                </h3>

                {product.description && (
                  <DescriptionCoupee texte={product.description} />
                )}

                <div className="flex gap-1 flex-wrap">
                  {etiquettesCarte(product).slice(0, 3).map((cert) => (
                    <span key={cert} className="px-[7px] py-[2px] rounded-[6px] text-[8px] font-semibold tracking-[0.3px] whitespace-nowrap" style={{ background: "rgba(13,31,36,0.06)", color: "#4b5357" }}>
                      {cert}
                    </span>
                  ))}
                  {etiquettesCarte(product).length > 3 && (
                    <span className="text-[8px] font-semibold self-center" style={{ color: "#9ca3af" }}>
                      +{etiquettesCarte(product).length - 3}
                    </span>
                  )}
                </div>


                {!(sansPrix && product.status !== "retired" && !badgeDisponibilite(product)) && (
                <div data-ligne-prix className="mt-auto pt-[6px]" style={{ borderTop: "1px solid #e5e7eb", containerType: "inline-size" }}>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] leading-tight text-muted-foreground">{product.status === "retired" ? "Non commandable" : badgeDisponibilite(product) ? "Pas encore commandable" : product.prix_ht != null ? <span data-prix-carte className="font-bold whitespace-nowrap" style={{ color: "rgb(17,17,17)", fontSize: "clamp(11px, 7.4cqw, 15px)" }}>{euros(avecTva(product.prix_ht, tva))} <span className="font-normal" style={{ fontSize: "0.78em" }}>{tva ? "TTC" : "HT"}</span></span> : "Prix sur devis"}</span>
                  {!sansPrix && !badgeDisponibilite(product) && offreGros(product, tarifs) && <PastilleGros offre={offreGros(product, tarifs)!} />}
                  </div>
                </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedProduct && (
        <>
          <div className="fixed inset-0 bg-black/30 z-[10000000]" onClick={() => setSelectedProduct(null)} />
          <div
            role="dialog"
            aria-label={selectedProduct.nom}
            className="fixed top-0 right-0 bottom-0 z-[10000001] overflow-y-auto flex flex-col"
            style={{ width: "min(420px, 100vw)", background: "#ffffff" }}
          >
            <div className="flex items-center justify-between px-6 py-5" style={{ borderBottom: "1px solid #f3f4f5" }}>
              <span className="text-[11px] font-bold tracking-[1px] uppercase" style={{ color: "#666666" }}>Fiche produit</span>
              <button onClick={() => setSelectedProduct(null)} aria-label="Fermer" className="w-[30px] h-[30px] rounded-lg flex items-center justify-center cursor-pointer" style={{ border: "none", background: "#f3f4f5", color: "#666666" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M18 6 6 18" /><path d="m6 6 12 12" />
                </svg>
              </button>
            </div>

            <div className="aspect-square overflow-hidden flex-shrink-0" style={{ background: "#f3f4f5" }}>
              {selectedProduct.image_a_venir && getProductImage(selectedProduct) === "/placeholder.svg" ? (
                <div className="w-full h-full flex items-center justify-center text-[12px] font-semibold uppercase tracking-[0.4px] text-muted-foreground">{MENTION_IMAGE_A_VENIR}</div>
              ) : (
                <img src={getProductImage(selectedProduct)} alt={selectedProduct.nom} className="w-full h-full object-cover" />
              )}
            </div>

            <div className="p-6 flex flex-col gap-4">
              {estNouveau(selectedProduct) && (
                <div className="-mb-2"><BadgeNouveau grand /></div>
              )}
              {badgeDisponibilite(selectedProduct) && (
                <div className="-mb-2"><BadgeStatut texte={badgeDisponibilite(selectedProduct)!} grand /></div>
              )}
              <h2 className="text-[15px] font-bold" style={{ color: "rgb(29,29,31)", textWrap: "balance" }}>{sansMotSeul(selectedProduct.nom)}</h2>

              {selectedProduct.volume && (
                <span className="text-[11px] font-semibold px-2 py-1 rounded-lg self-start" style={{ background: "#f3f4f5", color: "#666666" }}>
                  {selectedProduct.certifications.some(c => c.toLowerCase().includes("bio") || c.toLowerCase().includes("biologique")) ? "Bio · " : ""}{selectedProduct.volume}
                </span>
              )}

              {!sansPrix && (selectedProduct.prix_ht != null ? (
                <BlocPrix key={selectedProduct.slug} nom={selectedProduct.nom} prixHt={selectedProduct.prix_ht} offre={offreGros(selectedProduct, tarifs)} />
              ) : (
                <a href="/rdv" data-testid="prix-fiche" className="text-[13px] font-semibold underline" style={{ color: "rgb(17,17,17)" }}>Prix sur devis</a>
              ))}

              {selectedProduct.star_features.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedProduct.star_features.map((f) => (
                    <span key={f} className="px-2 py-1 rounded-lg text-[10px] font-semibold" style={{ background: "rgba(13,31,36,0.06)", color: "#4b5357" }}>
                      {f}
                    </span>
                  ))}
                </div>
              )}

              {selectedProduct.description && (
                <p className="text-[12px] leading-[1.65] whitespace-pre-line" style={{ color: "#666666" }}>{selectedProduct.description}</p>
              )}

              {selectedProduct.certifications.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold tracking-[0.5px] uppercase mb-2" style={{ color: "rgb(29,29,31)" }}>Certifications</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProduct.certifications.map((cert) => (
                      <span key={cert} className="px-2 py-1 rounded-lg text-[10px] font-semibold" style={{ background: "rgba(13,31,36,0.06)", color: "#4b5357" }}>
                        {cert}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedProduct.ingredients && (
                <div>
                  <p className="text-[10px] font-bold tracking-[0.5px] uppercase mb-1" style={{ color: "rgb(29,29,31)" }}>Ingrédients clés</p>
                  <p className="text-[12px]" style={{ color: "#666666" }}>{selectedProduct.ingredients}</p>
                </div>
              )}

              {selectedProduct.arome && (
                <div>
                  <p className="text-[10px] font-bold tracking-[0.5px] uppercase mb-1" style={{ color: "rgb(29,29,31)" }}>🌸 Arôme</p>
                  <p className="text-[12px]" style={{ color: "#666666" }}>{selectedProduct.arome}</p>
                </div>
              )}

              {selectedProduct.inci && (
                <div>
                  <p className="text-[10px] font-bold tracking-[0.5px] uppercase mb-1" style={{ color: "rgb(29,29,31)" }}>Composition INCI</p>
                  <p className="text-[11px] leading-[1.5]" style={{ color: "#666666" }}>{selectedProduct.inci}</p>
                </div>
              )}

              {/* Prix de vente conseillés, même calcul que biolystes.pro (JP, 29/10/2026, demande de Maison Lynéor) :
                  prix_conseilles du catalogue, sinon HT × 2,2 / × 3,5 / × 4,5, arrondis à l'euro. */}
              {!sansPrix && (() => {
                const pc = selectedProduct.prix_conseilles
                  ?? (selectedProduct.prix_ht != null
                    ? { milieu: Math.round(selectedProduct.prix_ht * 2.2), bio: Math.round(selectedProduct.prix_ht * 3.5), luxe: Math.round(selectedProduct.prix_ht * 4.5) }
                    : null);
                if (!pc) return null;
                return (
                  <div className="rounded-xl p-3 flex flex-col gap-1.5" style={{ background: "#f3f4f5" }} data-testid="prix-conseilles">
                    <p className="text-[10px] font-bold tracking-[0.5px] uppercase" style={{ color: "rgb(29,29,31)" }}>Prix de vente conseillés</p>
                    {([["Bas du marché", pc.milieu], ["Intermédiaire", pc.bio], ["Haut de gamme", pc.luxe]] as const).map(([lib, v]) => (
                      <div key={lib} className="flex justify-between">
                        <span className="text-[12px]" style={{ color: "rgb(17,17,17)" }}>{lib}</span>
                        <span className="text-[13px] font-semibold" style={{ color: "rgb(17,17,17)" }}>{v} €</span>
                      </div>
                    ))}
                  </div>
                );
              })()}
              {selectedProduct.status === "retired" && (
                <p className="text-[12px] font-semibold pt-2" style={{ color: "rgb(17,17,17)" }}>{MENTION_RETIRE} · non commandable</p>
              )}
              {badgeDisponibilite(selectedProduct) && (
                <p className="text-[12px] font-semibold pt-2" style={{ color: "rgb(17,17,17)" }} data-mention-statut>
                  {badgeDisponibilite(selectedProduct)} · non commandable pour le moment
                </p>
              )}

              <a href={CTA_URL} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-medium transition-colors" style={{ background: "rgb(29,29,31)", color: "#ffffff" }}>
                <CalendarDays className="w-4 h-4" /> Prendre rendez-vous
              </a>
            </div>
          </div>
        </>
      )}
    </section>
    </Tva.Provider>
  );
}
