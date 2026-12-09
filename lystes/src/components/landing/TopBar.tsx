import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getJsxT } from "@lystes/i18n/jsx-locale";

/**
 * Destination du bouton « Tester notre IA » du bandeau (JP, 07/12/2026 ;
 * libellé changé le 09/12/2026). Le bandeau ne copie plus rien : il ouvre le
 * diagnostic Lystes AI.
 */
const LIEN_DIAGNOSTIC = "https://lystes.ai/diagnostics";

/**
 * Barre d'annonce affichée au-dessus du header (page d'accueil).
 */
export function TopBar() {
  const { i18n } = useTranslation();
  const t = getJsxT("home-blocks", i18n.language);
  /* Deux-points à la française (espace insécable avant) seulement en français. */
  const deuxPoints = (i18n.language || "fr").toLowerCase().startsWith("fr") ? "\u00a0:" : ":";

  return (
    <div className="text-neutral-950" style={{ background: "#e1f3c5" }}>
      {/* biolystes.com (JP, 15/10/2026) : 16 px de marge au téléphone (px-4 au
          lieu de px-2) et deux lignes équilibrées, sans « produit. » seul en
          fin de ligne à 375 px. Écart 19 ter de ecarts_voulus.py. */}
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-1.5 px-4 py-2 sm:gap-3 sm:px-6 lg:px-8">
        {/* Le texte se replie sur deux lignes au besoin au lieu de déborder
            sous le bouton « Découvrez » : mesuré à 375 px, 306 px de texte pour 294
            disponibles. Plus de tiret long devant la consigne : deux-points. */}
        <span className="flex min-w-0 items-center gap-1.5 text-[10px] leading-[1.25] sm:gap-2 sm:whitespace-nowrap sm:text-[13px] sm:leading-none">
          <span aria-hidden="true" className="relative flex h-1.5 w-1.5 shrink-0 sm:h-2 sm:w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-neutral-950 opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-neutral-950 sm:h-2 sm:w-2" />
          </span>
          <span className="min-w-0 [text-wrap:balance]">
            <span className="font-semibold">{t("Gratuit")}{deuxPoints}</span>{" "}
            <span className="text-neutral-950/90">{t("Quel est la meilleur routine au monde ?")}</span>
          </span>
        </span>
        <a
          href={LIEN_DIAGNOSTIC}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${t("Tester notre IA")} ${LIEN_DIAGNOSTIC}`}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-neutral-950 px-2 py-1.5 text-[9px] font-semibold leading-none text-white transition-colors hover:bg-neutral-950/90 sm:px-[11px] sm:py-2 sm:text-[10px]"
        >
          <ArrowUpRight className="h-2.5 w-2.5" strokeWidth={2} />
          {t("Tester notre IA")}
        </a>
      </div>
    </div>
  );
}
