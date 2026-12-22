/* Prix HT et prix de gros du catalogue (JP, 22/12/2026) : pastille rose sur les
   cartes, bloc de prix de la fiche, jauge par quantité. Fichier identique dans
   biolystes.pro et biolystes.com (recopié par scripts/sync-catalogue-pro.mjs).
   Styles en ligne : les deux sites ne génèrent pas les mêmes classes. */
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { avecTva, economies, euros, nombre, pourcent, quantitePalier, type OffreGros } from "@/lib/tarifs-catalogue";

const NOIR = "rgb(17,17,17)";
const GRIS = "#666666";
const ROSE = "#b4134f";
const FOND_ROSE = "#fde7ef";

/** Bouton « TVA » de la barre de filtres (JP, 22/12/2026) : faux = prix HT, vrai = prix TTC. */
export const Tva = createContext(false);

/** Carte : « 4,44 € dès 5 000 pièces », sur la même ligne que le prix HT (JP, 22/12/2026).
    Les tailles suivent la largeur de la carte (cqw) : le parent porte containerType. */
export function PastilleGros({ offre }: { offre: OffreGros }) {
  const tva = useContext(Tva);
  return (
    <span
      data-prix-gros
      style={{ display: "inline-flex", flexShrink: 0, alignItems: "baseline", columnGap: 3, padding: "3px clamp(3px, 4cqw - 1.5px, 9px)", borderRadius: 10, background: FOND_ROSE, color: ROSE, lineHeight: 1.35, whiteSpace: "nowrap" }}
    >
      <span style={{ fontSize: "clamp(9px, 5.2cqw, 11px)", fontWeight: 700 }}>{euros(avecTva(offre.prix, tva))}</span>
      <span style={{ fontSize: "clamp(7px, 3.6cqw, 8px)" }}>dès {nombre(offre.des)}<span data-unite> pièces</span></span>
    </span>
  );
}

/** Fiche : prix de gros (ouvre la jauge) à côté du prix unitaire. */
export function BlocPrix({ nom, prixHt, offre }: { nom: string; prixHt: number; offre: OffreGros | null }) {
  const [ouverte, setOuverte] = useState(false);
  const tva = useContext(Tva);
  const etiquette = { display: "block", fontSize: 10, fontWeight: 700, letterSpacing: "0.5px", textTransform: "uppercase" } as const;
  const montant = { fontSize: 19, fontWeight: 700, lineHeight: 1.3, whiteSpace: "nowrap" } as const;
  const HT = <span style={{ fontSize: 11, fontWeight: 400 }}>{tva ? "TTC" : "HT"}</span>;
  return (
    <div data-testid="prix-fiche">
      <div style={{ display: "grid", gridTemplateColumns: offre ? "1fr 1fr" : "1fr", gap: 8 }}>
        {offre && (
          <button
            type="button"
            data-ouvre-jauge
            aria-haspopup="dialog"
            onClick={() => setOuverte(true)}
            style={{ textAlign: "left", border: "none", cursor: "pointer", borderRadius: 12, padding: "12px 14px", background: FOND_ROSE, color: ROSE, font: "inherit" }}
          >
            <span style={etiquette}>Prix de gros</span>
            <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
              <span style={montant}>{euros(avecTva(offre.prix, tva))} {HT}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
            </span>
            <span style={{ display: "block", fontSize: 11, whiteSpace: "nowrap" }}>dès {nombre(offre.des)} pièces</span>
          </button>
        )}
        <div style={{ borderRadius: 12, padding: "12px 14px", background: "#f3f4f5", color: NOIR }}>
          <span style={etiquette}>Prix normal</span>
          <span style={{ ...montant, display: "block" }}>{euros(avecTva(prixHt, tva))} {HT}</span>
          <span style={{ display: "block", fontSize: 11, color: GRIS }}>1 pièce</span>
        </div>
      </div>
      <p style={{ margin: "6px 0 0", fontSize: 11, lineHeight: 1.5, color: GRIS }}>
        {offre && <>Ouvrez le prix de gros pour voir le prix selon la&nbsp;quantité.<br /></>}Prix hors frais de livraison.
      </p>
      {offre && ouverte && <JaugeQuantite nom={nom} prixHt={prixHt} offre={offre} fermer={() => setOuverte(false)} />}
    </div>
  );
}

const STYLE_JAUGE = `
.jauge-quantite{-webkit-appearance:none;appearance:none;display:block;width:100%;height:44px;margin:0;padding:0;border:0;background:transparent;cursor:pointer;outline:none!important;box-shadow:none!important;touch-action:pan-y}
input.jauge-quantite.jauge-quantite.jauge-quantite{border:0!important;outline:none!important;background:transparent!important}
.jauge-quantite::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(to right,rgb(17,17,17) var(--part),#e5e7eb var(--part))}
.jauge-quantite::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-9px;border-radius:50%;background:#fff;border:6px solid rgb(17,17,17);box-sizing:border-box}
.jauge-quantite::-moz-range-track{height:6px;border-radius:3px;background:#e5e7eb}
.jauge-quantite::-moz-range-progress{height:6px;border-radius:3px;background:rgb(17,17,17)}
.jauge-quantite::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:#fff;border:6px solid rgb(17,17,17);box-sizing:border-box}
.jauge-quantite:focus-visible::-webkit-slider-thumb{outline:2px solid ${ROSE};outline-offset:2px}
.jauge-quantite:focus-visible::-moz-range-thumb{outline:2px solid ${ROSE};outline-offset:2px}
`;

function JaugeQuantite({ nom, prixHt, offre, fermer }: { nom: string; prixHt: number; offre: OffreGros; fermer: () => void }) {
  const tva = useContext(Tva);
  const prixNormal = avecTva(prixHt, tva);
  const paliers = offre.paliers.map((p) => ({ ...p, prix: avecTva(p.prix, tva) }));
  const taxe = tva ? "TTC" : "HT";
  const [rang, setRang] = useState(1); // premier palier avec remise
  const titre = useId();
  const curseur = useRef<HTMLInputElement>(null);
  const boite = useRef<HTMLDivElement>(null);
  const fermerRef = useRef(fermer);
  fermerRef.current = fermer;

  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null;
    curseur.current?.focus();
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        fermerRef.current();
        return;
      }
      if (e.key !== "Tab" || !boite.current) return;
      // Le clavier reste dans la fenêtre.
      const cibles = [...boite.current.querySelectorAll<HTMLElement>("button, input")];
      const premier = cibles[0];
      const dernier = cibles[cibles.length - 1];
      if (document.activeElement === (e.shiftKey ? premier : dernier)) {
        e.preventDefault();
        (e.shiftKey ? dernier : premier).focus();
      }
    };
    document.addEventListener("keydown", touche, true);
    return () => {
      document.removeEventListener("keydown", touche, true);
      avant?.focus?.();
    };
  }, []);

  const palier = paliers[rang];
  const part = rang / (paliers.length - 1);
  const ligne = { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, padding: "12px 0", borderTop: "1px solid #e5e7eb" } as const;
  const libelle = { fontSize: 13 } as const;
  const precision = { display: "block", marginTop: 2, fontSize: 11, color: GRIS } as const;
  const valeur = { fontSize: 15, fontWeight: 700, whiteSpace: "nowrap" } as const;

  return createPortal(
    <div
      style={{ position: "fixed", inset: 0, zIndex: 10000010, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: "rgba(0,0,0,0.4)" }}
      onClick={fermer}
    >
      <style>{STYLE_JAUGE}</style>
      <div
        ref={boite}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titre}
        data-jauge
        onClick={(e) => e.stopPropagation()}
        style={{ width: "min(440px, 100%)", maxHeight: "100%", overflowY: "auto", boxSizing: "border-box", padding: 24, borderRadius: 20, background: "#ffffff", color: NOIR, textAlign: "left" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div>
            <h3 id={titre} style={{ margin: 0, fontSize: 18, fontWeight: 600, lineHeight: 1.3, color: NOIR }}>Calculateur de quantité</h3>
            <p style={{ margin: "4px 0 0", fontSize: 12, lineHeight: 1.45, color: GRIS, textWrap: "balance" }}>{nom}</p>
          </div>
          <button
            type="button"
            onClick={fermer}
            aria-label="Fermer le calculateur"
            style={{ flexShrink: 0, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", border: "none", borderRadius: 10, background: "#f3f4f5", color: GRIS, cursor: "pointer" }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
          </button>
        </div>

        {/* La bulle suit le curseur ; aux extrémités elle reste dans la fenêtre. */}
        <div style={{ position: "relative", height: 30, marginTop: 24 }}>
          <span
            data-bulle
            style={{ position: "absolute", left: `clamp(32px, calc(12px + (100% - 24px) * ${part}), calc(100% - 54px))`, transform: "translateX(-50%)", padding: "5px 10px", borderRadius: 8, background: NOIR, color: "#ffffff", fontSize: 12, fontWeight: 600, lineHeight: "18px", whiteSpace: "nowrap" }}
          >
            {quantitePalier(palier)}
          </span>
        </div>
        <input
          ref={curseur}
          type="range"
          className="jauge-quantite"
          min={0}
          max={paliers.length - 1}
          step={1}
          value={rang}
          onChange={(e) => setRang(Number(e.target.value))}
          aria-label="Quantité commandée"
          aria-valuetext={`${quantitePalier(palier)} pièces, ${euros(palier.prix)} ${tva ? "toutes taxes comprises" : "hors taxes"} la pièce`}
          style={{ ["--part" as string]: `${part * 100}%` }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: GRIS, marginBottom: 16 }}>
          <span>1 pièce</span>
          <span>{nombre(paliers[paliers.length - 1].min)} et plus</span>
        </div>

        <div aria-live="polite">
          <div style={ligne}>
            <span style={libelle}>Remise sur quantité</span>
            <span data-remise style={valeur}>{palier.remise ? pourcent(palier.remise) : "Aucune"}</span>
          </div>
          <div style={ligne}>
            <span style={libelle}>
              Prix unitaire {taxe}
              <span style={precision}>Prix normal : {euros(prixNormal)}</span>
            </span>
            <span data-prix-unitaire style={{ ...valeur, fontSize: 20, color: palier.remise ? ROSE : NOIR }}>{euros(palier.prix)}</span>
          </div>
          <div style={ligne}>
            <span style={libelle}>
              Économies totales {taxe}
              <span style={precision}>pour {nombre(palier.min)} pièce{palier.min > 1 ? "s" : ""}</span>
            </span>
            <span data-economies style={valeur}>{euros(economies(palier, prixNormal))}</span>
          </div>
        </div>
        <p style={{ margin: "4px 0 0", fontSize: 11, color: GRIS }}>Prix {tva ? "TTC (TVA 20 %)" : "hors taxes"}, hors frais de livraison.</p>
      </div>
    </div>,
    document.body,
  );
}
