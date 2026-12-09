import { useEffect, useRef } from "react";
import { Activity, CalendarDays, ChevronDown, LayoutGrid, Lightbulb, Trophy, Users } from "lucide-react";
import produitBlanc1 from "@/assets/suivi-produit-nouveau-1.png.asset.json";
import produitBlanc2 from "@/assets/suivi-produit-nouveau-2.png.asset.json";
import produitBlanc3 from "@/assets/suivi-produit-nouveau-3.png.asset.json";
import produitBlanc4 from "@/assets/suivi-produit-nouveau-4.png.asset.json";
import produitBlanc5 from "@/assets/suivi-produit-nouveau-5.png.asset.json";

/* Reprise du tableau de bord d'accueil de Lystes AI (08/12/2026), avec les
   diagnostics cosmétiques à la place des essayages. Aucune donnée marchand. */
function lisse(xy: readonly (readonly [number, number])[], h: number) {
  const born = (v: number) => Math.min(h - 2, Math.max(2, v));
  if (xy.length < 3) return xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${born(y).toFixed(1)}`).join(" ");
  let d = `M${xy[0][0].toFixed(1)} ${born(xy[0][1]).toFixed(1)}`;
  for (let i = 0; i < xy.length - 1; i++) {
    const p0 = xy[i - 1] ?? xy[i];
    const p1 = xy[i];
    const p2 = xy[i + 1];
    const p3 = xy[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = born(p1[1] + (p2[1] - p0[1]) / 6);
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = born(p2[1] - (p3[1] - p1[1]) / 6);
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${born(p2[1]).toFixed(1)}`;
  }
  return d;
}

function cheminCourbe(points: number[], temps = 0, ouverture = 1) {
  const w = 300, h = 100, pas = w / (points.length - 1);
  const max = Math.max(...points), min = Math.min(...points);
  const xy = points.map((v, i) => [i * pas, h - 6 - (((v - min) / (max - min || 1)) * (h - 12) + Math.sin(temps * 0.0015 + i * 0.72) * 4) * ouverture] as [number, number]);
  return lisse(xy, h);
}

function Courbe({ points, className }: { points: number[]; className?: string }) {
  const ligne = cheminCourbe(points);
  return <svg className={"vg-svg-courbe " + (className ?? "")} viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
    <path d={`${ligne} L300 100 L0 100 Z`} className="vg-aire" />
    <path d={ligne} className="vg-trace" vectorEffect="non-scaling-stroke" />
  </svg>;
}

const SERIES = [[4, 6, 5, 8, 7, 10, 9, 13, 12, 15], [3, 5, 4, 4, 7, 6, 8, 7, 9, 11], [2, 4, 7, 6, 9, 12, 11, 14, 16, 18]];
const CHIFFRES_ANALYSE = [1916, 106, 248, 1860];
const COURBE_ANALYSE_Y = [88, 81, 42, 61, 115, 82, 38, 63, 98, 73, 59, 57, 93, 79, 83, 31, 51, 70, 89, 78];
const formatNombre = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

function cheminAnalyse(temps = 0, ouverture = 1) {
  const xy = COURBE_ANALYSE_Y.map((y, i) => [
    i * 600 / (COURBE_ANALYSE_Y.length - 1),
    80 + (y - 80) * ouverture + Math.sin(temps * 0.0015 + i * 0.72) * 6 * ouverture,
  ] as [number, number]);
  return lisse(xy, 160);
}

export default function BeneficesAnalystes() {
  const produits = [produitBlanc1, produitBlanc2, produitBlanc3, produitBlanc4, produitBlanc5];
  const racine = useRef<HTMLElement>(null);
  const trace = useRef<SVGPathElement>(null);
  const chiffres = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const surface = racine.current;
    const courbe = trace.current;
    if (!surface || !courbe) return;
    const mouvementReduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ecrire = (progression: number, temps: number) => {
      const ouverture = 1 - Math.pow(1 - progression, 3);
      CHIFFRES_ANALYSE.forEach((cible, i) => {
        const el = chiffres.current[i];
        if (el) el.textContent = formatNombre(Math.round(cible * ouverture));
      });
      courbe.setAttribute("d", cheminAnalyse(temps, ouverture));
    };
    if (mouvementReduit) { ecrire(1, 0); return; }

    let raf = 0;
    let debut: number | null = null;
    let active = false;
    const boucle = (temps: number) => {
      if (!active) return;
      if (debut === null) debut = temps;
      ecrire(Math.min(1, (temps - debut) / 1700), temps);
      raf = requestAnimationFrame(boucle);
    };
    const jouer = () => {
      if (active || document.hidden) return;
      active = true;
      raf = requestAnimationFrame(boucle);
    };
    const pauser = () => { active = false; cancelAnimationFrame(raf); };
    const observer = new IntersectionObserver(([entree]) => {
      if (entree.isIntersecting) jouer(); else pauser();
    }, { threshold: 0.15 });
    observer.observe(surface);
    const visibilite = () => {
      if (document.hidden) { pauser(); return; }
      const r = surface.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) jouer();
    };
    document.addEventListener("visibilitychange", visibilite);
    return () => { pauser(); observer.disconnect(); document.removeEventListener("visibilitychange", visibilite); };
  }, []);

  return <section ref={racine} className="vg-surface vg-analystes vg-analystes-accueil" data-gestion-vue="analystes">
    <div className="vg-ligne"><div><h2>Tableau de bord</h2><p className="vg-reference">Biolystes AI · démonstration</p></div></div>
    <header className="vg-ligne vg-filtres"><span><CalendarDays />30 derniers jours<ChevronDown /></span><nav className="vg-onglets"><span className="vg-actif"><LayoutGrid />Vue d’ensemble</span><span><Activity />Activité</span><span><Users />Équipe</span><span><Lightbulb />Insights</span></nav></header>
    <div className="vg-analyse-plaque">
      <div className="vg-chiffres-reference">{[
        ["Conversations", "−26 %", "vs 30 j précédents"],
        ["Collaborateurs IA sollicités", "−3 %", "vs 30 j précédents"],
        ["Diagnostics", "+12 %", "vs 30 j précédents"],
        ["Mon Équipe IA", "", "travaillent pour vous"],
      ].map(([titre, variation, note], i) => <article key={titre}><strong ref={(el) => { chiffres.current[i] = el; }}>{formatNombre(CHIFFRES_ANALYSE[i])}</strong><p>{titre}</p><small><b>{variation}</b> {note}</small>{i === 0 && <Courbe points={SERIES[1]} className="vg-mini" />}</article>)}</div>
      <div className="vg-courbe"><h3>Voici la courbe de vos conversations quotidiennes. <span>Sur les 30 derniers jours.</span></h3><nav className="vg-onglets"><span className="vg-actif">Conversations</span><span>Diagnostics</span></nav>
        <div className="vg-graphique"><div className="vg-graduations">{[120, 60, 0].map(n => <span key={n}>{n}</span>)}</div><div className="vg-graphique-vide"><svg className="vg-svg-courbe vg-grande" viewBox="0 0 600 160" preserveAspectRatio="none" aria-label="Courbe de conversations animée de la capture de référence"><path className="vg-grille" d="M0 2H600 M0 80H600 M0 158H600" /><path ref={trace} className="vg-trace" vectorEffect="non-scaling-stroke" d={cheminAnalyse()} /></svg></div></div>
        <div className="vg-dates"><span>15 juin</span><span>20 juin</span><span>25 juin</span><span>30 juin</span><span>5 juil.</span><span>10 juil.</span></div>
      </div>
      <aside className="vg-classement"><h3><Trophy />Top produits du mois</h3><p className="vg-reference">Les plus sollicités par vos clients</p><div className="vg-rangs">{produits.map((photo, i) => <div key={photo.url}><span>{i + 1}</span><img src={photo.url} alt={`Produit cosmétique ${i + 1}`} /><div><strong>Produit {String(i + 1).padStart(2, "0")}</strong><p>Photo de présentation</p></div></div>)}</div></aside>
    </div>
  </section>;
}
