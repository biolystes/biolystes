import balcon from "@/assets/vision-balcon-paris.jpg.asset.json";
import boutique from "@/assets/vision-boutique.png.asset.json";

/** Bloc « Notre vision » repris de Lystes AI, placé juste au-dessus du pied de page de l'accueil. */
const IMAGES = [
  { src: balcon.url, alt: "Immeubles haussmanniens et boutiques, vue depuis un balcon parisien" },
  { src: boutique.url, alt: "Le rendu boutique, en ligne" },
  { src: "/entreprise/gallery-3.webp", alt: "Une équipe derrière chaque produit" },
  { src: "/entreprise/gallery-2.webp", alt: "Chaque visiteur accompagné" },
  { src: "/entreprise/gallery-5.webp", alt: "La voix de votre marque" },
];

const CSS = `
.nv{width:100%;overflow:hidden;font-family:Inter,sans-serif;color:#121212}
.nv-wrap{max-width:1400px;margin:0 auto;padding:clamp(4rem,2rem + 6vw,8rem) 24px 0}
.nv .nv-t{margin:0;font-family:Inter,sans-serif;font-weight:400;font-size:clamp(1.75rem,1.25rem + 2.2vw,3.1rem);line-height:1.08;letter-spacing:-.015em;color:#121212}
.nv .nv-t i,.nv .nv-t em{font-style:italic}
.nv h2.nv-t{margin:0 0 .9rem;font-size:.75rem;font-weight:500;line-height:1.4;letter-spacing:.16em;text-transform:uppercase;color:#5a5a5a}
.nv h3.nv-t{font-family:'Instrument Serif',Georgia,serif;font-weight:400;letter-spacing:0;line-height:1.12}
.nv .nv-p{margin:1.5rem 0 0;max-width:46rem;font-size:clamp(1rem,.9rem + .4vw,1.25rem);line-height:1.6;color:#121212}
.nv-pin{display:flex;overflow-x:auto;padding:clamp(2rem,1rem + 3vw,4rem) 0;scrollbar-width:none}
.nv-pin::-webkit-scrollbar{display:none}
.nv-track{display:flex;gap:1.5rem;padding:0 24px}
.nv .nv-track img{display:block;height:62vh;width:auto;max-width:none;object-fit:cover;border-radius:4px}
@media (max-width:899px){.nv .nv-track img{height:46vh}}
`;

export function NotreVision() {
  return (
    <section className="nv">
      <style>{CSS}</style>
      <div className="nv-wrap">
        <div className="nv-two">
          <h2 className="nv-t">Notre <i>vision</i></h2>
          <h3 className="nv-t">Chaque projet devient une <em>marque premium&nbsp;</em>.</h3>
          <p className="nv-p">
            Biolystes imagine un monde où lancer sa marque de cosmétiques n'est plus réservé à ceux qui ont un laboratoire, un stock et des années devant eux. Une idée, une communauté, une envie suffisent : nous apportons les produits, l'identité, la boutique et l'accompagnement pour la faire vivre.
          </p>
        </div>
      </div>
      <div className="nv-pin">
        <div className="nv-track">
          {IMAGES.map((img) => (
            <img key={img.src} src={img.src} alt={img.alt} loading="lazy" />
          ))}
        </div>
      </div>
    </section>
  );
}
