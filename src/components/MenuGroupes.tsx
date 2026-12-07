/* Menus groupés de l'en-tête biolystes.com (02/12/2026, JP) : Innovation,
   Ressources et Services, avec icônes à gauche et une photo à droite. */
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Link as LienSite, useLocation } from "react-router-dom";
import { Bot, ChevronDown, FlaskConical, Leaf, Sparkles, CalendarHeart, Gift, Newspaper, MessageSquare, type LucideIcon } from "lucide-react";
import imgGoodies from "@/assets/fresh-drops-goodies.webp";
import imgSoin from "@/assets/entreprise/soin-biolystes.jpg.asset.json";
import visageScan from "@/assets/visage-diagnostic.jpg.asset.json";
import v2 from "@/assets/backstage/backstage_2.mp4.asset.json";
import v3 from "@/assets/backstage/backstage_3.mp4.asset.json";
import v4 from "@/assets/backstage/backstage_4.mp4.asset.json";

/* Le scan du visage (maillage animé du Diagnostiqueur IA), chargé seulement à l'ouverture du menu Solution. */
const FaceMeshScanner = lazy(() =>
  import("@lystes/features/landing-particuliers/components/diagnostic/FaceMeshScanner").then((m) => ({ default: m.FaceMeshScanner })));

/* Les trois vidéos de la carte Backstage de /meetup, dans le même ordre. */
const VIDEOS_BACKSTAGE = [v4.url, v2.url, v3.url];

/* Diaporama muet des vidéos Backstage, pour la photo d'un menu : chaque vidéo
   enchaîne sur la suivante ; sans animation, la photo du menu reste affichée. */
function DiaporamaBackstage({ image }: { image: string }) {
  const [i, setI] = useState(0);
  const [reduit, setReduit] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduit(mq.matches);
    const f = (e: MediaQueryListEvent) => setReduit(e.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  if (reduit) return <img src={image} alt="" className="absolute inset-0 w-full h-full object-cover" />;
  return (
    <video key={VIDEOS_BACKSTAGE[i]} src={VIDEOS_BACKSTAGE[i]} autoPlay muted playsInline preload="metadata"
      onEnded={() => setI((k) => (k + 1) % VIDEOS_BACKSTAGE.length)}
      className="absolute inset-0 w-full h-full object-cover" />
  );
}

export type Entree = { to: string; libelle: string; detail: string; icone: LucideIcon };
export type Groupe = { libelle: string; image: string; legende: string; scan?: boolean; backstage?: boolean; entrees: Entree[] };

/* Entrée de menu : une adresse absolue (https://lystes.ai) est un lien sortant et
   s'ouvre dans un nouvel onglet ; une adresse courte reste dans le site. */
const ADRESSE_EXTERNE = /^https?:\/\//i;

export function LienEntree({ to, className, onClick, courant, children }:
  { to: string; className?: string; onClick?: () => void; courant?: boolean; children: ReactNode }) {
  if (ADRESSE_EXTERNE.test(to)) {
    return (
      <a href={to} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <LienSite to={to} aria-current={courant ? "page" : undefined} className={className} onClick={onClick}>
      {children}
    </LienSite>
  );
}

export const GROUPES_MENU: Groupe[] = [
  {
    libelle: "Solutions", image: visageScan.url, scan: true, legende: "",
    entrees: [
      { to: "https://lystes.ai", libelle: "Agents IA", detail: "Vos équipes IA pour vendre et créer", icone: Bot },
      { to: "/innovation", libelle: "Innovation", detail: "Toujours plus d'innovation", icone: Sparkles },
    ],
  },
  {
    libelle: "Services", image: imgGoodies, legende: "Faites rayonner votre marque", backstage: true,
    entrees: [
      { to: "/meetup", libelle: "Meetup", detail: "Des lieux pour vos événements", icone: CalendarHeart },
      { to: "/goodies", libelle: "Goodies", detail: "Objets et emballages à votre logo", icone: Gift },
      { to: "/rp", libelle: "RP", detail: "Articles de presse et e-réputation", icone: Newspaper },
    ],
  },
  {
    libelle: "Ressources", image: imgSoin.url, legende: "Des formules propres et transparentes",
    entrees: [
      { to: "/avis", libelle: "Témoignages clients", detail: "Les témoignages de nos clientes", icone: MessageSquare },
      { to: "/formules-et-ingredients", libelle: "Formules", detail: "Nos formules et ingrédients", icone: FlaskConical },
      { to: "/standard-de-beaute-propre", libelle: "Beauté propre", detail: "Notre standard et nos engagements", icone: Leaf },
    ],
  },
];

export function MenuGroupe({ groupe, light }: { groupe: Groupe; light: boolean }) {
  const [ouvert, setOuvert] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const actif = groupe.entrees.some((e) => e.to === pathname);
  useEffect(() => setOuvert(false), [pathname]);
  useEffect(() => {
    if (!ouvert) return;
    const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOuvert(false); };
    document.addEventListener("mousedown", f);
    return () => document.removeEventListener("mousedown", f);
  }, [ouvert]);
  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOuvert(true)} onMouseLeave={() => setOuvert(false)}>
      <button type="button" aria-expanded={ouvert} onClick={() => setOuvert((o) => !o)}
        className={`inline-flex items-center gap-1 text-[13px] min-[1700px]:text-sm font-medium whitespace-nowrap transition-colors px-3 min-[1366px]:px-2 min-[1700px]:px-4 py-2 rounded-full ${
          light ? "text-white/85 hover:bg-white/10 hover:text-white" : actif || ouvert ? "bg-[#f3f4f5] text-foreground" : "text-foreground/70 hover:text-foreground hover:bg-[#f3f4f5]"}`}>
        {groupe.libelle}
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${ouvert ? "rotate-180" : ""}`} />
      </button>
      {ouvert && (
        <div className="absolute top-full pt-2 z-50" style={{ left: "50%", transform: "translateX(-50%)" }}>
          <div className="flex gap-3 p-3 text-foreground" style={{ width: 520, background: "#ffffff", borderRadius: 22, border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 20px 50px -20px rgba(0,0,0,0.25)" }}>
            <ul className="flex flex-col gap-1 py-1" style={{ flex: 1, minWidth: 0 }}>
              {groupe.entrees.map(({ to, libelle, detail, icone: Icone }) => (
                <li key={to}>
                  <LienEntree to={to} courant={pathname === to}
                    className="group flex items-center gap-3 rounded-2xl p-2.5 hover:bg-[#f3f4f5] transition-colors">
                    <span className="flex w-9 h-9 shrink-0 items-center justify-center rounded-xl bg-[#f3f4f5] group-hover:bg-white">
                      <Icone className="w-[18px] h-[18px]" strokeWidth={1.6} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-medium leading-tight">{libelle}</span>
                      <span className="block text-[12px] text-foreground/55 leading-snug mt-0.5">{detail}</span>
                    </span>
                  </LienEntree>
                </li>
              ))}
            </ul>
            <div className="relative shrink-0 overflow-hidden" style={{ width: 190, minHeight: 200, borderRadius: 16 }}>
              {groupe.scan ? (
                <div className="absolute inset-0 [&>*]:w-full [&>*]:h-full">
                  <Suspense fallback={<img src={groupe.image} alt="" className="w-full h-full object-cover" />}>
                    <FaceMeshScanner imageUrl={groupe.image} />
                  </Suspense>
                </div>
              ) : groupe.backstage ? (
                <DiaporamaBackstage image={groupe.image} />
              ) : (
                <img src={groupe.image} alt="" className="absolute inset-0 w-full h-full object-cover" />
              )}
              {groupe.legende && (<>
              <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.7), rgba(0,0,0,0.1) 55%, transparent)" }} />
              <p className="absolute bottom-3 left-3 right-3 text-[13px] leading-snug text-white font-medium">{groupe.legende}</p>
              </>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
