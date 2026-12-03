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
.nv-two{display:grid;grid-template-columns:1fr;gap:1.5rem}
@media (min-width:900px){.nv-two{grid-template-columns:1fr 1.35fr;gap:3rem}}
.nv .nv-t{margin:0;font-family:Inter,sans-serif;font-weight:400;font-size:45px;line-height:1.05;letter-spacing:-.02em;color:#121212}
.nv .nv-t i,.nv .nv-t em{font-style:italic}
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
          <div>
            <h3 className="nv-t">Chaque visiteur <em>accompagné</em>.</h3>
            <p className="nv-p">
              Biolystes imagine un monde où aucune fiche produit n'est laissée sans réponse, où chaque client est guidé, rassuré et converti par une équipe IA à l'image de la marque. Le conseil, l'essayage, la photo, l'après-vente : une équipe entière derrière chaque produit.
            </p>
          </div>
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
