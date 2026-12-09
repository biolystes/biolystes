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
        /* Le scanner garde les proportions de sa photo (jamais étiré). */
        .benefices-cosmetiques #diagnostic-facemesh-slot canvas {
          width: auto !important; height: auto !important;
          max-width: 100% !important; max-height: 100% !important;
        }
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
        @media (max-width: 767px) {
          .blocs-secteur .benefices-cosmetiques #agents-biolystes > .reveal {
            padding: 84px 0 28px !important;
          }
          .blocs-secteur .benefices-cosmetiques #agents-biolystes > .reveal h2 {
            font-size: 36px !important;
          }
          /* Les cartes gardent leurs largeurs distinctes et leur hauteur de
             379 px sur téléphone ; les points restent disponibles. */
        }
      `}</style>
      <div dangerouslySetInnerHTML={{ __html: bloc }} />
      {slots.map(({ kind, element }) => createPortal(
        <EcommerceBenefitPreview kind={kind} />, element, kind,
      ))}
    </div>
  );
}
