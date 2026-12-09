import { useEffect, useMemo, useRef, useState } from "react";
import { VueCopilote } from "@lystes/features/solutions/vision/VuesGestion";
import { adresseCerveau } from "@lystes/features/solutions/vision/VisiteEquipes";
import huileVideo from "@/assets/huile-corporelle-video.mp4.asset.json";
import huilePoster from "@/assets/huile-corporelle-poster.jpg.asset.json";
import BeneficesAnalystes from "./BeneficesAnalystes";

export type BenefitPreviewKind = "product" | "brain" | "analysts" | "copilot";

/** Aperçus de la section bénéfices, repris de Lystes AI et limités à la cosmétique. */
export default function EcommerceBenefitPreview({ kind }: { kind: BenefitPreviewKind }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const brainUrl = useMemo(() => {
    if (kind !== "brain") return "";
    return adresseCerveau().replace(
      "/cerveau-carte/index.html",
      "/cerveau-carte-benefices/index.html?tour=1&visite=pistache",
    );
  }, [kind]);

  useEffect(() => {
    const element = root.current;
    const content = canvas.current;
    if (!element || !content) return;
    const resize = () => {
      const scale = kind === "product"
        ? Math.min(element.clientWidth / 1286, element.clientHeight / 962)
        : element.clientWidth / 973;
      content.style.transform = `scale(${scale})`;
      content.style.left = kind === "product" ? `${(element.clientWidth - 1286 * scale) / 2}px` : "0px";
      if (kind === "copilot") content.style.height = `${element.clientHeight / scale}px`;
    };
    resize();
    const sizes = new ResizeObserver(resize);
    sizes.observe(element);
    const visibility = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.1 });
    visibility.observe(element);
    return () => { sizes.disconnect(); visibility.disconnect(); };
  }, [kind]);

  return <div ref={root} className="benefit-preview" data-benefit-preview={kind}>
    <div ref={canvas} className="benefit-preview-canvas">
      {visible && <>
        {kind === "brain" && <iframe src={brainUrl} title="Le cerveau IA de votre marque cosmétique" allow="fullscreen" />}
        {kind === "analysts" && <BeneficesAnalystes />}
        {kind === "copilot" && <VueCopilote cosmetique />}
        {kind === "product" && <iframe
          src="/demo-eclose-benefices/index.html?landing=1&loop=1&v=20261209-video"
          title="Éclose Paris : fiche soin et conversation IA avant l’achat"
          onLoad={(event) => {
            const photo = "/demo-eclose/img/produit.webp";
            event.currentTarget.contentWindow?.postMessage({
              type: "lh-media",
              /* 09/12/2026 : la photo du produit laisse place à sa vidéo, en boucle et sans son. */
              src: huileVideo.url,
              kind: "video",
              poster: huilePoster.url,
              nom: "Cure beauté quotidienne<br>éclat et vitalité",
              desc: "Une formule quotidienne de vitamines et minéraux qui soutient la peau de l’intérieur, en complément des soins appliqués.",
              prix: "",
              scenario: "eclose",
              conversation: [
                { qui: "cliente", texte: "J’aimerais en savoir un peu plus sur le produit. Est-ce qu’il est bio ?" },
                { qui: "agent", texte: "La fiche ne mentionne pas de certification bio. Cette cure apporte des vitamines et des minéraux qui soutiennent la peau de l’intérieur." },
              ],
              photo,
            }, window.location.origin);
          }}
        />}
      </>}
    </div>
  </div>;
}
