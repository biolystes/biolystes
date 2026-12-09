import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import bloc from "./benefices-cosmetiques.tmpl.html?raw";
import stylesApercus from "./ecommerce-benefit-previews.css?raw";
import stylesVues from "./benefices-vues-gestion.css?raw";
import EcommerceBenefitPreview, { type BenefitPreviewKind } from "./EcommerceBenefitPreview";

const KINDS: BenefitPreviewKind[] = ["product", "brain", "analysts", "copilot"];

/** Section « Allez plus loin avec Biolystes AI ».
 *  Adaptation locale de Lystes AI : seules les cartes cosmétiques sont conservées. */
export default function BeneficesCosmetiques() {
  const racine = useRef<HTMLDivElement>(null);
  const [slots, setSlots] = useState<{ kind: BenefitPreviewKind; element: HTMLElement }[]>([]);

  useEffect(() => {
    const el = racine.current;
    if (!el) return;
    setSlots(KINDS.flatMap((kind) => {
      const element = el.querySelector<HTMLElement>(`#benefit-${kind}-slot`);
      return element ? [{ kind, element }] : [];
    }));
  }, []);

  return (
    <div ref={racine} className="benefices-cosmetiques-montage">
      <style>{stylesVues}</style>
      <style>{stylesApercus}</style>
      <style>{`
        .blocs-secteur .benefices-cosmetiques #agents-biolystes > .reveal h2 {
          font-size: clamp(36px, 5vw, 56px) !important;
          font-weight: 300 !important;
          line-height: 1.05 !important;
          max-width: 760px !important;
        }
        .blocs-secteur .benefices-cosmetiques #agents-biolystes > .reveal p {
          max-width: 560px !important;
          color: var(--ink-soft) !important;
        }
        .benefices-cosmetiques .cartes6 > div > a { display: none !important; }
        .blocs-secteur .benefices-cosmetiques .cartes6 h4 { font-size: 12.5px; }
        @media (max-width: 767px) {
          .blocs-secteur .benefices-cosmetiques #agents-biolystes > .reveal {
            padding: 84px 0 28px !important;
          }
          .blocs-secteur .benefices-cosmetiques #agents-biolystes > .reveal h2 {
            font-size: 36px !important;
          }
          /* Réglages du carrousel mobile repris de home-mobile.css (Lystes AI). */
          .benefices-cosmetiques .cartes6 {
            gap: 12px; padding-inline: 16px; scroll-padding-inline: 16px;
            overscroll-behavior-x: contain;
          }
          .benefices-cosmetiques-montage .benefices-cosmetiques .cartes6 > div {
            --home-benefit-height: clamp(220px, 68vw, 280px);
            width: calc(100vw - 48px); flex-basis: calc(100vw - 48px);
            min-width: 0; padding: 12px; scroll-snap-align: start;
          }
          .benefices-cosmetiques .cartes6 > div > .wf,
          .benefices-cosmetiques .cartes6 .wf-media,
          .benefices-cosmetiques .cartes6 .wf-portfolio,
          .benefices-cosmetiques .cartes6 .wf-avis,
          .benefices-cosmetiques .cartes6 .wf-split3,
          .benefices-cosmetiques .cartes6 .benefit-preview,
          .benefices-cosmetiques #benefit-copilot-slot > .benefit-preview,
          .benefices-cosmetiques #benefit-copilot-slot {
            height: var(--home-benefit-height); flex: 0 0 var(--home-benefit-height);
          }
          .benefices-cosmetiques .benefit-preview[data-benefit-preview="brain"],
          .benefices-cosmetiques .benefit-preview[data-benefit-preview="analysts"] {
            height: auto; aspect-ratio: 973 / 616; flex: 0 0 auto;
          }
          .benefices-cosmetiques .cartes6 > .carte-essayage-large > .wf-media { padding: 16px; }
          .benefices-cosmetiques .cartes6 h4 { overflow-wrap: anywhere; }
          .benefices-cosmetiques .cartes6-dots { display: none; }
        }
      `}</style>
      <div dangerouslySetInnerHTML={{ __html: bloc }} />
      {slots.map(({ kind, element }) => createPortal(
        <EcommerceBenefitPreview kind={kind} />, element, kind,
      ))}
    </div>
  );
}
