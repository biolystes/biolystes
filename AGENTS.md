# Project rules

- Render desktop and mobile header entries from the same ordered collection, so grouped menus and direct links cannot drift in order.

- Keep the public magazines catalogue in local price-free data and its page in the shared public frame; never import Lystes dashboard checkout or publisher prices into the public bundle.
- Keep RP filtering (readership, editorial positioning, audience bands) in the local magazines data module and render it with the catalogue's filter-bar look, so the page logic stays testable and visually consistent.

- Reuse CarteBackstage for the Goodies Meetup promotion with a configurable title and destination, so both pages share the same video slideshow while keeping their distinct actions.

- Register context-menu suppression once at the app entry point with hot-reload cleanup, so all pages and portals share the behavior without duplicate listeners.

- Keep Meetup's display-prop photo carousel in its own Embla component with local asset pointers and reduced-motion handling, so venue cards remain separate and media stays resilient to Lystes resyncs.

- Biolystes pages (src/) must import their own images from `src/assets`, never from `lystes/src/assets`: the `lystes/` folder is overwritten when it is resynced from the other project, so files can disappear and break the build.
- Keep BioPage's SalonSlides on Embla with a shared data-driven slide template, so each slide can have distinct central and side media without duplicating its layout.
- Keep additional-product eligibility in `src/data/offres.ts` and test it independently of presentation, so pack descriptions cannot drift from the rule.
- Keep the embedded creators gallery's sector row off biolystes.com's home page through the `sansOnglets` flag on `HomeCreatorsGallery` (set in the cosmetique entry of `BlocsAccueilSecteur`), so sector names coming from the embedded view cannot appear on the home page; re-apply it after `lystes/` is resynced.
- Keep /agents-ia's creators gallery in « équipes IA » mode via the `equipes` flag on `HomeCreatorsGallery` (AgentsVisionRawPage), so it shows lystes.ai's AI teams rather than plain creators; re-apply it after `lystes/` is resynced.
- Keep the Biolystes Agents IA team-card adaptations in its local vision template (cosmetic photography only, no try-on card), so the imported general-purpose Lystes content cannot reintroduce unrelated examples; re-apply after resync.
- Account links (signup/login) always resolve (also the hardcoded inscription links in lystes landing Footer and BioPage) through `src/lib/comptes.ts` to biolystes.pro, including the `adresseCompte` hook in `lystes/src/lib/lien-lystes.tsx` and the connexion link in the agents-vision template; re-apply after `lystes/` is resynced, so no account button can point to lystes.ai.
- Catalogue availability badges and orderability go through `src/data/disponibilite.ts`, never by editing the synced `src/data/catalogue-pro/products.ts`, so a resync cannot reintroduce orderable « à venir » products.
- The home hero in lystes BioPage has no project field: it keeps only the « Prendre rendez-vous » button pointing at `CTA_URL` (biolystes.pro/rdv), left-aligned at its own width on mobile (`.lyh.lyh--bio .lyh-btns--seul .lyh-btn-black`); re-apply after `lystes/` is resynced.
- Keep the `export` on `HomeExperienceCarousel` in `lystes/src/pages/BioPage.tsx` so the /a-propos page mounts the same photo carousel as the home page; re-apply it after `lystes/` is resynced.
- Keep the « Gérer mes cookies » link (`to: "#cookies"`) in the Légal column of `colonnesBiolystes` in `lystes/src/components/landing/Footer.tsx`; `src/components/BandeauCookies.tsx` listens for clicks on `a[href="#cookies"]` to reopen the consent banner. Re-apply it after `lystes/` is resynced, so visitors can always change their cookie choice.
- Keep the Agents IA page container (`.biolystes-ai-scope .wrap`) at its configured max-width in *both* `lystes/src/features/solutions/agents-vision-page.tmpl.html` and `lystes/src/features/shot/biolystes-scope.css`, and keep the product-mockup scene (`.lyv-scene`) capped at its designed width, so widening the page cannot make the floating card cover the mockup; re-apply after `lystes/` is resynced.
- Google Analytics (G-B5TSLW9P7Y) lives only in `index.html`, once, after a `gtag('consent','default')` that denies everything; the visitor's choice is stored by `src/lib/consentement.ts` (same key read in `index.html`). Never add a second GA/GTM tag, and never grant consent by default.
- Keep the « Inspiré K-beauty » ritual list in `src/data/k-beauty.ts` and its duplicated « (K-Beauty Inspiration) » products in `src/data/k-beauty-copies.ts` (added to PRODUITS_VISIBLES, images resolved via slugOrigine), never in the synced products.ts, so a resync cannot drop them.
- Keep the header's grouped menus (Innovation, Ressources, Services: icons left, photo right, compact panel) in `src/components/MenuGroupes.tsx`, wired via `GROUPES_MENU`/`MenuGroupe` in `lystes/src/components/landing/Header.tsx` (desktop and mobile), with only À propos and Avis left in `MENU_BIOLYSTES`; keep the footer's /formules-et-ingredients and /standard-de-beaute-propre links; re-apply after `lystes/` is resynced.
- Label the /faq link « Questions fréquentes » in the menu and the footer (JP, 02/12/2026); re-apply after `lystes/` is resynced.
- List an ingredient family as « absent de chaque formule » on `/standard-de-beaute-propre` only when `src/test/pages-standard-propre.test.ts` checks it against the INCI list of every product in the synced catalogue; a claim without a failing test behind it does not go on the page.
- Keep the home header's « Fresh drops » pill in `src/components/FreshDrops.tsx` (identity: white, black, #f3f4f5, one font, no shadow, no green; panel = slideshow only, arrow CTAs and an elongated active indicator), and keep its wiring in `BasculeCible` of `lystes/src/components/landing/Header.tsx` (import of `@/components/FreshDrops`, the old « E-commerce | Agents IA » pill no longer rendered); re-apply that wiring after `lystes/` is resynced, so the header keeps its local slideshow.

- Keep the home « Notre vision » block (from Lystes AI) in `src/components/NotreVision.tsx`, mounted just above the Footer in `lystes/src/pages/BioPage.tsx`; re-apply that mount after `lystes/` is resynced.
- Keep the spinning logo in lystes landing Header and Footer at an equal fixed width and height (44px, matching the `img.animate-spin-slow` max-width), so it never renders oval; re-apply after `lystes/` is resynced.
- Render header menu entries through `LienEntree` in `src/components/MenuGroupes.tsx`, which opens absolute addresses in a new tab, and keep the mobile panel in `lystes/src/components/landing/Header.tsx` free of a hardcoded Agents IA link and of the `/agents-ia` filter; re-apply after `lystes/` is resynced, so desktop and mobile cannot drift.

- Keep the saleable offer keys and Premium benefits in the price-free `src/data/offres-publiques.ts`; keep amounts in `src/data/offres.ts` for private tariffs, so public content cannot import offer prices.
- Adapt Premium contract sections from the approved local offer data before rendering or saving drafts, so legacy template offers cannot override its confirmed benefits and instalments.
