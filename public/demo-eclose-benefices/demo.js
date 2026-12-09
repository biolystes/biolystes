/* La fiche Éclose, vivante, dans l'onglet « Vos produits » de /accueil-v2.

   La page vit à sa taille réelle (1286 px comme la fiche du deck) et se
   réduit à la largeur de l'iframe d'un seul transform, téléphone compris :
   JP veut la photo à gauche et le chat à droite partout, « pour que ça soit
   pas trop long » (10/10). La version téléphone reste dans le code (SEUIL). Elle écrit sa hauteur réduite dans
   data-hauteur : la page parente y règle son cadre, et lit les zones data-z
   pour éclairer chaque agent pendant la visite guidée.

   Ce qui bouge, comme sur la vraie fiche : la conversation dans le chat,
   l'espace qui tourne entre questions, avis et actualités (en pause sous la
   souris), les fenêtres « Voir tout » et « Pourquoi acheter ce soin ? », et
   le vrai diagnostic de /shot, ouvert par la page parente.

   La page parente pilote l'espace qui tourne par window.demoEclose.onglet(n) :
   la visite y ouvre la FAQ, les avis ou les actualités, puis le rend (null).

   Avec ?vue=chat, la page ne montre que le chat, où la conversation se joue :
   c'est l'encart de l'Expert produit IA (JP, 10/10 : « on voit le déroulé de
   la conversation dans la note », la fiche, elle, reste au repos). */
(function () {
  "use strict";
  var site = document.getElementById("site");
  /* SEUIL : largeur d'iframe sous laquelle la fiche passerait en une colonne.
     0 : jamais, sur demande de JP (10/10). */
  var BUREAU = 1286, SEUIL = 0, DUREE = 6000;
  var VUE_CHAT = new URLSearchParams(window.location.search).get("vue") === "chat";
  var LARGEUR_CHAT = 464;
  var mode = "";
  var reduction = "transform"; // "zoom" une fois l'essaim joué
  var largeurTel = 390;
  var couche = null;      // la fenêtre ouverte, et son voile
  var declencheur = null; // l'élément qui l'a ouverte, pour lui rendre le focus
  var tour = null;        // la rotation en cours
  var dialogue = null;    // la conversation en cours
  var conversationLanding = null, scenarioLanding = null;
  var expertActif = false, expertLecture = false, expertTour = null;
  function lancerExpert() {
    if (!expertActif || expertLecture || essaimEtat !== "fini") return;
    expertLecture = true;
    var tourExpert = expertTour;
    var v = site.querySelector("video");
    var demarre = false, attenteVideo = null;
    function commencer() {
      if (demarre) return;
      demarre = true;
      if (attenteVideo) clearTimeout(attenteVideo);
      if (!expertActif || expertTour !== tourExpert) return;
      site.classList.add("expert-conversation");
      var c = site.querySelector(".fiche .chat");
      if (!c) return;
      var photo = site.querySelector(".galerie"), panier = site.querySelector(".panier");
      var echelle = site.getBoundingClientRect().width / site.offsetWidth;
      var place = photo && panier && echelle > 0
        ? (photo.getBoundingClientRect().bottom - panier.getBoundingClientRect().bottom) / echelle - 16 : 244;
      var fil = c.querySelector(".fil");
      if (!fil) { fil = document.createElement("div"); fil.className = "fil"; c.insertBefore(fil, c.querySelector(".chat-carte")); }
      fil.style.height = "0px";
      fil.dataset.expertMax = String(Math.max(80, Math.min(244, place)));
      if (dialogue) dialogue.arreter();
      fil.replaceChildren();
      dialogue = jouerConversation(c, { fin: function () {
        if (expertActif && expertTour === tourExpert) window.parent.postMessage({ lystesExpert: "fin", tour: tourExpert }, window.location.origin);
      } });
      ajuster();
    }
    // Une promesse de lecture peut rester en attente indéfiniment si la vidéo
    // ne reçoit plus de données : le chat ne doit jamais rester vide pour cela.
    if (v) {
      attenteVideo = setTimeout(commencer, 1500);
      try {
        var lecture = v.play();
        if (lecture && lecture.then) { lecture.then(commencer, commencer); return; }
      } catch (e) { /* La première image reste visible et le chat démarre. */ }
    }
    commencer();
  }
  function expert(actif, id) {
    if (expertActif === actif && expertTour === id) { if (actif) lancerExpert(); return; }
    expertActif = actif; expertTour = id; expertLecture = false;
    if (dialogue) dialogue.arreter();
    site.classList.remove("expert-conversation");
    var c = site.querySelector(".fiche .chat");
    var fil = c && c.querySelector(".fil");
    if (fil) { fil.replaceChildren(); if (!conversationLanding && !VUE_CHAT) fil.remove(); }
    if (actif) lancerExpert();
    ajuster();
  }

  /* ---------- Taille ---------- */
  function rendre() {
    if (VUE_CHAT) {
      if (!mode) {
        mode = "chat";
        site.className = "site vue-chat";
        site.innerHTML = '<div class="fiche">' + chat(true) + "</div>";
        dialogue = jouerConversation(site.querySelector(".chat"));
      }
      ajuster();
      return;
    }
    var tel = window.innerWidth < SEUIL;
    /* Sur téléphone, la fiche s'élargit avec l'écran (390 à 600 px) au lieu
       d'être agrandie : au-delà de 600, elle grossirait de moitié. */
    largeurTel = Math.max(390, Math.min(window.innerWidth, 600));
    var m = tel ? "telephone" : "bureau";
    if (m !== mode) {
      mode = m;
      fermer(false);
      if (tour) tour.arreter();
      if (dialogue) dialogue.arreter();
      site.className = "site" + (tel ? " mobile" : "");
      site.innerHTML = ficheEclose();
      brancher();
    }
    site.style.width = tel ? largeurTel + "px" : "";
    ajuster();
  }
  function ajuster() {
    if (typeof essaimEtat !== "undefined" && essaimEtat === "joue") return;
    var k = window.innerWidth / (mode === "chat" ? LARGEUR_CHAT : mode === "telephone" ? largeurTel : BUREAU);
    /* Après l'essaim, la fiche reste réduite par `zoom` (comme pendant l'essaim) : repasser
       à `transform` redessinerait tout le texte d'un pixel de côté, un saut visible. */
    if (reduction === "zoom") { site.style.transform = "none"; site.style.zoom = String(k); }
    else site.style.transform = "scale(" + k + ")";
    var h = Math.ceil(site.offsetHeight * k);
    /* Iframe masquée (autre onglet) : on garde la dernière vraie hauteur, la
       page parente la retrouve juste au retour. */
    if (!h) return;
    document.body.style.height = h + "px";
    document.documentElement.setAttribute("data-hauteur", String(h));
  }

  /* ---------- Accessibilité des zones cliquables ---------- */
  function cliquable(el, role) {
    el.setAttribute("role", role);
    el.setAttribute("tabindex", "0");
  }

  /* ---------- L'espace qui tourne ---------- */
  function faireTourner(el) {
    el.classList.add("vivant");
    var onglets = [].slice.call(el.querySelectorAll(".et-onglets span"));
    var panneaux = [].slice.call(el.querySelectorAll(".et-panneau"));
    var liens = [].slice.call(el.querySelectorAll(".mini-pied a"));
    var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var etat = 0, ecoule = 0, avant = performance.now(), pause = false, fini = false, tenu = false, gele = false;
    el.querySelector(".et-onglets").setAttribute("role", "tablist");
    function montrer(n) {
      etat = n; ecoule = 0;
      onglets.forEach(function (o, i) {
        o.classList.toggle("actif", i === n);
        o.setAttribute("aria-selected", i === n ? "true" : "false");
        o.setAttribute("tabindex", i === n ? "0" : "-1");
        o.querySelector("b").style.width = (i === n && (calme || tenu) ? 100 : 0) + "%";
      });
      panneaux.forEach(function (p, i) { p.hidden = i !== n; });
      liens.forEach(function (l, i) { l.hidden = i !== n; });
    }
    onglets.forEach(function (o, i) {
      o.setAttribute("role", "tab");
      o.addEventListener("click", function () { montrer(i); });
      o.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        var n = (etat + (e.key === "ArrowRight" ? 1 : onglets.length - 1)) % onglets.length;
        montrer(n);
        onglets[n].focus();
      });
    });
    /* Sous la souris ou au clavier, on lit : la jauge s'arrête. */
    el.addEventListener("pointerenter", function () { pause = true; });
    el.addEventListener("pointerleave", function () { pause = false; });
    el.addEventListener("focusin", function () { pause = true; });
    el.addEventListener("focusout", function () { pause = false; });
    function pas(t) {
      if (fini) return;
      var dt = t - avant; avant = t;
      if (!pause && !couche && !calme && !tenu && !gele) {
        ecoule += Math.min(dt, 100);
        var f = Math.min(1, ecoule / DUREE);
        onglets[etat].querySelector("b").style.width = f * 100 + "%";
        if (f >= 1) montrer((etat + 1) % onglets.length);
      }
      requestAnimationFrame(pas);
    }
    montrer(0);
    requestAnimationFrame(pas);
    return {
      arreter: function () { fini = true; },
      /* L'essaim photographie la fiche au repos (1er onglet, jauge à zéro) et la rend telle quelle. */
      geler: function () { gele = true; montrer(0); },
      reprendre: function () { gele = false; },
      /* La visite tient un onglet (0, 1 ou 2) le temps de son étape, puis le rend (null). */
      tenir: function (n) {
        if (n == null) {
          if (tenu) { tenu = false; montrer(etat); }
          return;
        }
        tenu = true;
        montrer(n);
      },
    };
  }
  /* L'essaim d'agents (le même moteur que le tableau de bord ; essaim.js est son
     paquet : `npm run essaim:fiche`) reconstruit la fiche une seule fois, quand la
     page parente la voit pour la première fois au défilement, sans phase
     d'introduction (JP, 28/11/2026). Jamais rejoué ensuite.
     - Avant le départ, la fiche est masquée par un voile : le rendu final ne se montre
       jamais avant l'animation, qui part d'une page vide.
     - Pendant l'essaim, la fiche est réduite par `zoom` et non par `transform` : le
       moteur lit le zoom et reconstruit alors aux mêmes positions et tailles que la
       vraie fiche, sans saut quand la vraie page revient. */
  var essaimEtat = "attente"; // attente, joue, fini
  var voile = null;
  var swCourant = null, essaimArrete = false;
  function transparente(c) { return !c || c === "transparent" || /rgba\([^)]*,\s*0\)$/.test(c); }
  function poserVoile() {
    if (voile || essaimEtat !== "attente" || VUE_CHAT) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    voile = document.createElement("div");
    voile.setAttribute("aria-hidden", "true");
    var fond = getComputedStyle(site).backgroundColor;
    if (transparente(fond)) fond = getComputedStyle(document.body).backgroundColor;
    if (transparente(fond)) fond = "#fff";
    voile.style.cssText = "position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;pointer-events:none;background:" + fond;
    document.body.appendChild(voile);
    chargerEssaim();
  }
  function lever() { if (voile) { voile.remove(); voile = null; } }
  /* Le paquet de l'essaim (84 ko) se charge dès que la fiche est prête, bien avant le défilement : au
     déclenchement, les agents partent aussitôt (en ligne, le chargement à la demande prenait de 0,3 à 4 s). */
  var essaimScript = null, essaimAttente = [];
  function chargerEssaim(suite, echec) {
    if (window.LystesSwarm) { if (suite) suite(); return; }
    if (suite) essaimAttente.push([suite, echec]);
    if (essaimScript) return;
    essaimScript = document.createElement("script");
    essaimScript.src = "essaim.js";
    essaimScript.onload = function () { var q = essaimAttente; essaimAttente = []; q.forEach(function (c) { c[0](); }); };
    essaimScript.onerror = function () { var q = essaimAttente; essaimAttente = []; essaimScript = null; q.forEach(function (c) { if (c[1]) c[1](); }); };
    document.head.appendChild(essaimScript);
  }
  function essaim() {
    if (essaimEtat !== "attente" || VUE_CHAT) return false;
    /* Mouvement réduit, onglet masqué : la fiche finale, tout de suite, sans voile. */
    if ((window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) || document.hidden) { essaimEtat = "fini"; return false; }
    poserVoile();
    if (!voile) { essaimEtat = "fini"; return false; }
    essaimEtat = "joue";
    /* Filet : jamais de maquette blanche plus de 1,5 s. Si l'essaim n'a pas démarré (paquet absent, erreur,
       navigateur qui bloque), le voile se lève et la fiche finale s'affiche, sans rejeu. */
    setTimeout(function () { if (essaimEtat === "joue" && !document.querySelector("swarm-rebuild")) rendreLaMain(); }, 1500);
    var echelle = window.innerWidth / BUREAU;
    /* La fiche au repos, comme à son premier instant : l'essaim la photographie ainsi et la vraie
       page revient dans le même état (rotation de l'espace sur le 1er onglet, conversation du chat
       reprise au début). Sans cela, la vraie fiche aurait continué de bouger sous l'essaim. */
    /* La vidéo du produit revient à sa première image et attend : l'essaim en photographie cette
       image, et la vraie vidéo repart de la même au retour (sinon la photo changerait d'un coup). */
    function videoAuDebut() {
      var v = site.querySelector("video");
      if (!v) return Promise.resolve();
      return new Promise(function (ok) {
        var fin = setTimeout(ok, 400);
        function pret() { clearTimeout(fin); ok(); }
        function caler() { v.pause(); if (v.currentTime === 0 && v.readyState >= 2) { pret(); return; } v.addEventListener("seeked", pret, { once: true }); v.currentTime = 0; }
        if (v.readyState >= 1) caler(); else v.addEventListener("loadedmetadata", caler, { once: true });
      });
    }
    function figer() {
      /* Les bandes qui défilent (avis) reviennent à leur point de départ et attendent. */
      [].forEach.call(site.querySelectorAll(".et-piste"), function (p) { p.style.animation = "none"; });
      if (tour && tour.geler) tour.geler();
      if (dialogue) dialogue.arreter();
      var c = site.querySelector(".fiche .chat");
      var fil = c && c.querySelector(".fil");
      if (fil) fil.replaceChildren();
      if (c) { dialogue = jouerConversation(c); dialogue.arreter(); }
    }
    function relancer() {
      [].forEach.call(site.querySelectorAll(".et-piste"), function (p) { p.style.animation = ""; });
      var v = site.querySelector("video");
      if (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      var c = site.querySelector(".fiche .chat");
      var fil = c && c.querySelector(".fil");
      if (tour && tour.reprendre) tour.reprendre();
      if (dialogue) dialogue.arreter();
      if (fil) fil.replaceChildren();
      if (expertActif) lancerExpert();
      else if (c) dialogue = jouerConversation(c);
    }
    function rendreLaMain() {
      reduction = "zoom";
      essaimEtat = "fini";
      swCourant = null;
      ajuster();
      lever();
      relancer();
      /* La page parente reprend l'avance du carrousel : le dernier agent est parti. */
      try { window.parent.postMessage({ lystesEssaim: "fin" }, window.location.origin); } catch (e) { /* page autonome */ }
    }
    /* Images de l'essaim posées et décodées : seulement alors les agents s'en vont. */
    function imagesPretes(hote) {
      var imgs = hote && hote.shadowRoot ? [].slice.call(hote.shadowRoot.querySelectorAll("img")) : [];
      return Promise.all(imgs.map(function (i) { return i.complete ? (i.decode ? i.decode().catch(function () {}) : 0) : new Promise(function (ok) { i.onload = i.onerror = ok; }); }));
    }
    function partir() {
      if (essaimEtat !== "joue") return; // le filet a déjà rendu la fiche finale
      figer();
      videoAuDebut().then(lancer);
    }
    function lancer() {
      if (essaimEtat !== "joue") return;
      if (essaimArrete) { rendreLaMain(); return; }
      try {
        /* La fiche garde sa mise en page : même largeur, réduite par le zoom. */
        reduction = "zoom";
        site.style.transform = "none";
        site.style.zoom = String(echelle);
        var sw;
        sw = window.LystesSwarm.createSwarm({
          trigger: "manual", speed: 1, sansIntro: true, noScrollGate: true,
          region: site, etiquettesDansCadre: true, fondsBlancs: true,
          /* JP, 28/11 : étiquettes #e1f3c5 à texte noir (17,8:1) ; flèche #6b9a2a, assez foncée pour se voir sur fond blanc (3,3:1). */
          badgeAgents: { fond: "#e1f3c5", texte: "#000", curseur: "#6b9a2a" }, maxHeight: site.offsetHeight + 400,
          /* Fin réelle : le dernier bloc est posé. Les agents ne partent qu'ensuite. */
          onComplete: function () {
            imagesPretes(document.querySelector("swarm-rebuild")).then(function () {
              setTimeout(function () { sw.release(); }, 500);
            });
          },
        });
        var guet = new MutationObserver(function () {
          if (document.querySelector("swarm-rebuild")) return;
          guet.disconnect();
          rendreLaMain();
        });
        swCourant = sw;
        sw.start();
        var attente = 0;
        (function voir() {
          if (document.querySelector("swarm-rebuild")) {
            guet.observe(document.documentElement, { childList: true });
            /* Le fond de l'essaim (0,5 s) couvre la zone : le voile s'efface dessous. */
            setTimeout(lever, 700);
            /* Filets : rien de construit au bout de 4 s, ou essaim encore là après 30 s : la vraie fiche revient. */
            setTimeout(function () {
              var h = document.querySelector("swarm-rebuild");
              var w = h && h.shadowRoot && h.shadowRoot.querySelector(".world");
              if (essaimEtat === "joue" && (!w || !w.children.length)) { try { sw.stop(); } catch (e) { rendreLaMain(); } }
            }, 4000);
            setTimeout(function () { if (essaimEtat === "joue") { try { sw.stop(); } catch (e) { rendreLaMain(); } } }, 30000);
          } else if (attente++ < 100) setTimeout(voir, 30);
          else { guet.disconnect(); rendreLaMain(); }
        })();
      } catch (e) { rendreLaMain(); }
    }
    chargerEssaim(partir, rendreLaMain);
    return true;
  }
  /* L'utilisateur change de slide pendant l'essaim : il s'arrête, la fiche finale s'affiche, pas de rejeu. */
  function arreterEssaim() {
    if (essaimEtat !== "joue") return;
    essaimArrete = true;
    if (swCourant) swCourant.stop();
  }
  window.demoEclose = {
    expert: expert,
    onglet: function (n) { if (tour) tour.tenir(n); },
    preparer: poserVoile,
    essaim: essaim,
    arreter: arreterEssaim,
    /* La visite quitte la 1re étape avant le départ : la vraie fiche revient, l'essaim ne jouera plus. */
    annuler: function () { if (essaimEtat === "attente") { essaimEtat = "fini"; lever(); } },
  };

  /* ---------- La conversation jouée dans le chat ----------
     Même geste que la démonstration de l'accueil (fiche-produit-demo.html) :
     la question de la cliente s'écrit dans le champ, part, puis la réponse
     de l'agent arrive d'un bloc. Le fil a une hauteur fixe : la fiche ne
     grandit pas pendant la conversation, la page ne saute pas. Les anciens
     messages pâlissent puis sortent par le haut. */
  var RY = { CAR: 38, APRES_AGENT: 2600, APRES_CLIENT: 1800, DEBUT: 1200, BOUCLE: 4200 };
  function detailsCarte(action, texte, image) {
    var details = document.createElement("details");
    details.className = "lh-details";
    var ouvrir = document.createElement("summary");
    ouvrir.textContent = action + " ↗";
    var contenu = document.createElement("p");
    contenu.textContent = texte;
    details.append(ouvrir, contenu);
    if (image) {
      var photo = document.createElement("img");
      photo.src = image; photo.alt = "Aperçu · " + texte;
      details.appendChild(photo);
    }
    return details;
  }
  function bulle(m) {
    var ligne = document.createElement("div");
    ligne.className = "ligne " + m.qui;
    var cadre = document.createElement("div");
    var b = document.createElement("div");
    b.className = "bulle";
    if (m.carte) {
      b.classList.add("riche");
      var texte = document.createElement("p");
      texte.textContent = m.texte;
      var titre = document.createElement("b");
      titre.textContent = m.carte.titre;
      var carteRiche = document.createElement("div");
      carteRiche.className = "lh-petite-carte lh-action-card";
      var infosCarte = document.createElement("div");
      infosCarte.className = "lh-carte-infos";
      infosCarte.append(titre, detailsCarte("Voir", m.carte.detail));
      carteRiche.appendChild(infosCarte);
      b.append(texte, carteRiche);
      if (Array.isArray(m.carte.images) && m.carte.images.length === 2) {
        var paire = document.createElement("div");
        paire.className = "lh-avant-apres";
        m.carte.images.forEach(function (src, i) {
          var figure = document.createElement("figure");
          var img = document.createElement("img");
          img.src = src;
          img.alt = (i === 0 ? "Avant" : "Après") + " · " + m.carte.titre;
          var label = document.createElement("figcaption");
          label.textContent = i === 0 ? "Avant" : "Après";
          figure.append(img, label);
          paire.appendChild(figure);
        });
        /* Avant/après seul, sans titre ni lien « Voir » : les deux photos parlent d'elles-mêmes. */
        carteRiche.className = "lh-petite-carte lh-avant-apres-seul";
        carteRiche.replaceChildren(paire);
      }
    } else if (m.avis != null) {
      var a = ECLOSE.avis[m.avis];
      b.classList.add("riche");
      b.innerHTML = '<div class="qui"><img src="/iconeai1.png" alt=""><span>Agent Lystes</span></div>'
        + "<p></p>" + carres(10) + '<p class="citation"></p><p class="auteur"></p>';
      b.querySelectorAll("p")[0].textContent = m.intro;
      b.querySelector(".citation").textContent = "« " + a[4] + " »";
      b.querySelector(".auteur").textContent = a[0] + ", " + a[2];
    } else if (m.routine) {
      b.classList.add("riche");
      b.innerHTML = '<div class="qui"><img src="/iconeai1.png" alt=""><span>Agent Lystes</span></div><p></p>'
        + '<div class="routine">' + ECLOSE.routine.map(function (r) {
          return '<div><img src="' + r[0] + '" alt=""><b></b><span>' + etoile(9, "#111") + r[2] + "</span></div>";
        }).join("") + "</div>";
      b.querySelector("p").textContent = m.intro;
      [].forEach.call(b.querySelectorAll(".routine b"), function (el, i) { el.textContent = ECLOSE.routine[i][1]; });
    } else {
      b.textContent = m.texte;
    }
    if (Array.isArray(m.points)) {
      var liste = document.createElement("ul");
      liste.className = "lh-liste";
      m.points.forEach(function (point) {
        var item = document.createElement("li");
        item.textContent = point;
        liste.appendChild(item);
      });
      b.appendChild(liste);
    }
    var temoignage = m.temoignage || m.avisExemple;
    if (temoignage) {
      b.classList.add("riche");
      var avis = document.createElement("div");
      avis.className = "lh-petite-carte lh-avis";
      var avisTitre = document.createElement("b");
      avisTitre.textContent = m.avisExemple ? "Avis clients · Exemple Éclose Paris" : "Avis cliente";
      var etoiles = document.createElement("span");
      etoiles.className = "lh-note";
      etoiles.setAttribute("aria-label", temoignage.note + " sur 5");
      for (var n = 0; n < 5; n++) {
        var etoileAvis = document.createElement("i");
        etoileAvis.textContent = n < temoignage.note ? "★" : "☆";
        etoiles.appendChild(etoileAvis);
      }
      var citation = document.createElement("p");
      citation.textContent = "« " + temoignage.texte.split(". ")[0] + ". »";
      var auteur = document.createElement("span");
      auteur.className = "qui";
      auteur.textContent = temoignage.auteur + " · " + (temoignage.marque || "Éclose Paris") + " · " + (temoignage.source || "Reviewlust");
      avis.append(etoiles, avisTitre, citation, auteur, detailsCarte("Lire l’avis", temoignage.texte));
      b.appendChild(avis);
    }
    if (Array.isArray(m.produits)) {
      b.classList.add("riche");
      if (m.titreProduits) {
        var produitsTitre = document.createElement("b");
        produitsTitre.className = "lh-cartes-titre";
        produitsTitre.textContent = m.titreProduits;
        b.appendChild(produitsTitre);
      }
      var suggestions = document.createElement("div");
      suggestions.className = "lh-suggestions";
      suggestions.setAttribute("aria-label", "Suggestions de produits");
      suggestions.tabIndex = 0;
      m.produits.forEach(function (p) {
        var produit = document.createElement("div");
        produit.className = "lh-petite-carte lh-suggestion";
        var image = document.createElement("img");
        image.src = p.image; image.alt = p.nom;
        var nom = document.createElement("b");
        nom.textContent = p.nom;
        var infos = document.createElement("div");
        infos.className = "lh-produit-infos";
        infos.appendChild(nom);
        infos.appendChild(detailsCarte("Voir le produit", p.detail || p.nom, p.image));
        produit.append(image, infos);
        suggestions.appendChild(produit);
      });
      b.appendChild(suggestions);
    }
    if (m.boutique) {
      b.classList.add("riche");
      var boutique = document.createElement("div");
      boutique.className = "lh-petite-carte lh-boutique";
      var photoBoutique = document.createElement("img");
      photoBoutique.src = m.boutique.image; photoBoutique.alt = m.boutique.titre;
      var infosBoutique = document.createElement("div");
      infosBoutique.className = "lh-carte-infos";
      var nomBoutique = document.createElement("b");
      nomBoutique.textContent = m.boutique.titre;
      var texteBoutique = document.createElement("p");
      texteBoutique.className = "qui";
      texteBoutique.textContent = m.boutique.texte;
      infosBoutique.append(nomBoutique, texteBoutique);
      var rdv = document.createElement("span");
      rdv.className = "lh-rdv";
      rdv.setAttribute("aria-disabled", "true");
      rdv.textContent = (m.boutique.action || "Prendre rendez-vous en boutique") + " ↗";
      infosBoutique.appendChild(rdv);
      boutique.append(photoBoutique, infosBoutique);
      b.appendChild(boutique);
    }
    if (Array.isArray(m.resultats)) {
      b.classList.add("riche");
      m.resultats.forEach(function (r) {
        var resultat = document.createElement("div");
        resultat.className = "lh-petite-carte lh-resultat";
        var miniature = document.createElement("img");
        miniature.src = r.image; miniature.alt = r.titre + " · Seed";
        var infosResultat = document.createElement("div");
        infosResultat.className = "lh-carte-infos";
        var titreResultat = document.createElement("b");
        titreResultat.textContent = r.titre;
        infosResultat.append(titreResultat, detailsCarte("Voir l’avant / après", r.detail, r.image));
        resultat.append(miniature, infosResultat);
        b.appendChild(resultat);
      });
    }
    if (Array.isArray(m.photos)) {
      b.classList.add("riche");
      var photos = document.createElement("div");
      photos.className = "lh-photos" + (m.titrePhotos ? " lh-clients-photos" : "") + (m.photosSeules ? " lh-photos-plein-cadre" : "");
      if (m.titrePhotos) {
        var titrePhotos = document.createElement("b");
        titrePhotos.className = "lh-cartes-titre";
        titrePhotos.textContent = m.titrePhotos;
        if (!m.photosSeules) b.appendChild(titrePhotos);
        photos.setAttribute("aria-label", m.titrePhotos);
        photos.tabIndex = 0;
      }
      m.photos.forEach(function (photo) {
        var figurePhoto = document.createElement("figure");
        var imagePhoto = document.createElement("img");
        imagePhoto.src = photo.image; imagePhoto.alt = photo.legende;
        var legendePhoto = document.createElement("figcaption");
        legendePhoto.textContent = photo.legende;
        figurePhoto.appendChild(imagePhoto);
        if (!m.photosSeules) figurePhoto.appendChild(legendePhoto);
        if (m.titrePhotos && !m.photosSeules) figurePhoto.appendChild(detailsCarte("Voir la photo", photo.legende, photo.image));
        photos.appendChild(figurePhoto);
      });
      b.appendChild(photos);
    }
    if (m.invitation) {
      var invitation = document.createElement("div");
      invitation.className = "lh-invitation-essayage";
      var invitationTexte = document.createElement("p");
      invitationTexte.textContent = m.invitation.texte;
      var invitationAction = document.createElement("span");
      invitationAction.className = "lh-invitation-action";
      invitationAction.setAttribute("role", "button");
      invitationAction.setAttribute("aria-disabled", "true");
      invitationAction.textContent = m.invitation.libelle + " ↗";
      if (m.invitation.texte) invitation.appendChild(invitationTexte);
      invitation.appendChild(invitationAction);
      b.appendChild(invitation);
    }
    if (m.coupon) {
      b.classList.add("riche");
      var coupon = document.createElement("div");
      coupon.className = "lh-coupon";
      var offre = document.createElement("span");
      offre.className = "lh-coupon-label";
      offre.textContent = m.coupon.titre;
      var code = document.createElement("strong");
      code.textContent = m.coupon.code;
      var conditions = document.createElement("span");
      conditions.className = "lh-coupon-detail";
      conditions.textContent = m.coupon.detail;
      var copier = document.createElement("button");
      copier.type = "button";
      copier.className = "lh-copier";
      copier.setAttribute("aria-label", "Copier le code " + m.coupon.code);
      copier.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></svg><span>Copier</span>';
      var statut = document.createElement("span");
      statut.className = "lh-coupon-statut";
      statut.setAttribute("role", "status");
      copier.addEventListener("click", function () {
        if (!navigator.clipboard) { statut.textContent = "Code à sélectionner : " + m.coupon.code; return; }
        navigator.clipboard.writeText(m.coupon.code).then(function () {
          copier.querySelector("span").textContent = "Copié";
          statut.textContent = "Code copié";
        }).catch(function () { statut.textContent = "Code à sélectionner : " + m.coupon.code; });
      });
      coupon.append(offre, code, conditions, copier, statut);
      b.appendChild(coupon);
    }
    cadre.appendChild(b);
    if (conversationLanding && b.classList.contains("riche")) {
      var pieces = document.createElement("div");
      pieces.className = "lh-pieces";
      [].slice.call(b.children).forEach(function (el) {
        if (el.matches(".lh-avis")) pieces.prepend(el);
        else if (el.matches(".lh-petite-carte, .lh-cartes-titre, .lh-suggestions, .lh-photos, .lh-coupon, .lh-invitation-essayage")) pieces.appendChild(el);
      });
      if (pieces.childElementCount) cadre.appendChild(pieces);
      if (!b.textContent.trim() && !b.childElementCount) b.remove();
    }
    ligne.appendChild(cadre);
    return ligne;
  }
  function jouerConversation(chatEl, options) {
    options = options || {};
    var premiereBoucleFinie = false;
    function annoncerFin() {
      if (!premiereBoucleFinie && options.fin) { premiereBoucleFinie = true; options.fin(); }
    }
    var fil = chatEl.querySelector(".fil");
    var champ = chatEl.querySelector(".chat-champ");
    if (!fil || !champ) return { arreter: function () {} };
    // Landing waits for its selected script instead of flashing the original greeting.
    if (chatEl.classList.contains("lh-chat-reference") && !conversationLanding) return { arreter: function () {} };
    var repos = champ.textContent;
    var T = conversationLanding || ECLOSE.conversation;
    var boucleLanding = !!(window.location && new URLSearchParams(window.location.search).get("loop") === "1");
    var pas = 0, minuteur = null, fini = false, defilementPhotos = null;
    var frappeExpert = null;
    var indicateur = null;
    var suivre = true;
    var cadreExpert = null;
    var taillesExpert = options.fin && typeof ResizeObserver !== "undefined" ? new ResizeObserver(function () {
      /* Mesurer au prochain affichage : écrire la hauteur directement dans le
         ResizeObserver qui vient de la lire provoque une boucle du navigateur. */
      if (fini || cadreExpert !== null) return;
      cadreExpert = requestAnimationFrame(function () { cadreExpert = null; agrandirExpert(); });
    }) : null;
    function agrandirExpert() {
      if (!options.fin || fini) return;
      var hauteur = [].reduce.call(fil.children, function (total, ligne) {
        return total + ligne.offsetHeight;
      }, 0);
      var limite = Number(fil.dataset.expertMax) || 244;
      var prochaine = Math.min(limite, hauteur) + "px";
      if (fil.style.height !== prochaine) fil.style.height = prochaine;
      /* Au-delà du plafond, on suit le dernier message comme un vrai chat. */
      fil.scrollTop = fil.scrollHeight;
    }
    function defilement() {
      if (!suivre) suivre = fil.scrollHeight - fil.clientHeight - fil.scrollTop < 24;
    }
    function lecture() { suivre = false; }
    function actualiser() {
      if (conversationLanding && suivre) {
        var dernier = fil.lastElementChild;
        var premiereCarte = dernier && dernier.querySelector(".lh-petite-carte");
        if (premiereCarte) {
          fil.scrollTop += premiereCarte.getBoundingClientRect().top - fil.getBoundingClientRect().top - 24;
        } else fil.scrollTop = fil.scrollHeight;
      }
    }
    if (conversationLanding) {
      // Native scrolling keeps the history readable without a visible rail.
      fil.removeAttribute("aria-hidden");
      fil.tabIndex = 0;
      fil.setAttribute("aria-label", "Historique de la conversation");
      fil.addEventListener("scroll", defilement);
      fil.addEventListener("wheel", lecture, { passive: true });
      fil.addEventListener("touchstart", lecture, { passive: true });
      fil.addEventListener("keydown", lecture);
      fil.addEventListener("transitionend", actualiser);
    }
    /* 21/11/2026, JP : le chat de la fiche reste animé (frappe, indicateur, bulles). */
    function stopper() {
      fini = true;
      if (taillesExpert) taillesExpert.disconnect();
      if (cadreExpert !== null && typeof cancelAnimationFrame !== "undefined") cancelAnimationFrame(cadreExpert);
      cadreExpert = null;
      clearTimeout(minuteur);
      clearTimeout(frappeExpert);
      clearInterval(defilementPhotos);
      if (indicateur) indicateur.remove();
      fil.removeEventListener("scroll", defilement);
      fil.removeEventListener("wheel", lecture);
      fil.removeEventListener("touchstart", lecture);
      fil.removeEventListener("keydown", lecture);
      fil.removeEventListener("transitionend", actualiser);
      champ.classList.remove("saisie");
      champ.textContent = repos;
      champ.scrollLeft = 0;
    }
    function plus_tard(f, ms) { minuteur = setTimeout(function () { if (!fini) f(); }, ms); }
    function empiler() {
      if (conversationLanding) return;
      var k = [].slice.call(fil.children);
      k.forEach(function (el, i) {
        var depuisLaFin = k.length - 1 - i;
        el.classList.toggle("pale", depuisLaFin === 2);
        el.classList.toggle("partie", depuisLaFin >= 3);
      });
      while (fil.children.length > 6) fil.removeChild(fil.firstElementChild);
    }
    function poser(m, instant) {
      var l = bulle(m);
      var texteExpert = options.fin && m.qui === "agent" && m.texte && !m.carte && !m.avis && !m.routine
        && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? l.querySelector(".bulle") : null;
      if (texteExpert) {
        var texteComplet = texteExpert.textContent;
        var lettres = 0;
        texteExpert.textContent = "";
        function ecrireExpert() {
          if (fini) return;
          lettres = Math.min(texteComplet.length, lettres + 3);
          texteExpert.textContent = texteComplet.slice(0, lettres);
          agrandirExpert();
          if (lettres < texteComplet.length) frappeExpert = setTimeout(ecrireExpert, 40);
        }
        frappeExpert = setTimeout(ecrireExpert, 40);
      }
      fil.appendChild(l);
      if (taillesExpert) taillesExpert.observe(l);
      agrandirExpert();
      var galeriePhotos = l.querySelector(".lh-clients-photos");
      if (galeriePhotos && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        clearInterval(defilementPhotos);
        defilementPhotos = setInterval(function () {
          if (fini || document.hidden || galeriePhotos.matches(":hover, :focus-within")) return;
          var premiere = galeriePhotos.querySelector("figure");
          if (!premiere) return;
          var auBout = galeriePhotos.scrollLeft >= galeriePhotos.scrollWidth - galeriePhotos.clientWidth - 2;
          galeriePhotos.scrollTo({ left: auBout ? 0 : galeriePhotos.scrollLeft + premiere.offsetWidth + 12, behavior: "smooth" });
        }, 2200);
      }
      if (instant) { l.classList.add("vue", "sans-transition"); empiler(); actualiser(); agrandirExpert(); return; }
      requestAnimationFrame(function () { requestAnimationFrame(function () { if (fini) return; l.classList.add("vue"); empiler(); actualiser(); }); });
    }
    function taper(texte, apres) {
      champ.textContent = "";
      /* La question tient sur une ligne : au-delà du champ, elle glisse vers la
         gauche comme dans une vraie saisie, au lieu de déborder de la carte. */
      champ.scrollLeft = 0;
      champ.classList.add("saisie");
      var i = 0;
      (function lettre() {
        if (fini) return;
        if (i >= texte.length) { apres(); return; }
        champ.textContent = texte.slice(0, ++i);
        champ.scrollLeft = champ.scrollWidth;
        minuteur = setTimeout(lettre, RY.CAR);
      })();
    }
    function suivant() {
      /* Une fenêtre ouverte par-dessus la fiche : la conversation attend. */
      if (couche) { plus_tard(suivant, 800); return; }
      if (pas >= T.length) {
        annoncerFin();
        if (conversationLanding) {
          if (boucleLanding) plus_tard(function recommencer() {
            if (document.hidden) { plus_tard(recommencer, 800); return; }
            clearInterval(defilementPhotos);
            fil.replaceChildren();
            fil.scrollTop = 0;
            suivre = true;
            pas = 0;
            suivant();
          }, RY.BOUCLE);
          return;
        }
        /* La routine reste lisible, puis tout s'efface et l'agent redit bonjour. */
        plus_tard(function () {
          [].forEach.call(fil.children, function (l) { l.classList.add("partie"); });
          plus_tard(function () {
            fil.replaceChildren();
            pas = 1;
            poser(T[0], false);
            plus_tard(suivant, RY.APRES_AGENT);
          }, 600);
        }, RY.BOUCLE - RY.APRES_AGENT);
        return;
      }
      var m = T[pas++];
      if (m.qui === "cliente") {
        taper(m.texte, function () {
          plus_tard(function () {
            champ.classList.remove("saisie");
            champ.textContent = repos;
            champ.scrollLeft = 0;
            poser(m, false);
            plus_tard(suivant, RY.APRES_CLIENT);
          }, 420);
        });
        return;
      }
      if (conversationLanding) {
        indicateur = document.createElement("div");
        indicateur.className = "lh-typing";
        indicateur.setAttribute("aria-label", "L’agent écrit");
        indicateur.innerHTML = "<i></i><i></i><i></i>";
        fil.appendChild(indicateur);
        actualiser();
        plus_tard(function () {
          if (indicateur) indicateur.remove();
          indicateur = null;
          poser(m, false);
          plus_tard(suivant, m.carte || m.produits || m.temoignage || m.avisExemple || m.coupon || m.photos ? 6500 : RY.APRES_AGENT);
        }, 1200);
      } else {
        poser(m, false);
        plus_tard(suivant, RY.APRES_AGENT);
      }
    }
    /* Landing starts at rest, then types the visitor's first question. */
    if (!conversationLanding) {
      poser(T[0], true);
      pas = 1;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      /* Sans mouvement : les trois premiers messages, posés une fois pour toutes. */
      if (conversationLanding) poser(T[0], true);
      if (T[1]) poser(T[1], true); if (T[2]) poser(T[2], true);
      annoncerFin();
    } else {
      plus_tard(suivant, VUE_CHAT ? 500 : RY.DEBUT);
    }
    return { arreter: stopper };
  }

  /* ---------- Les fenêtres ----------
     Une vraie fenêtre : la fiche dessous devient inerte, la tabulation tourne
     dans la fenêtre, Échap ferme et rend le focus à ce qui l'a ouverte. */
  function focusables() {
    return couche ? [].slice.call(couche.querySelectorAll('[tabindex="0"], a[href], button')).filter(function (el) {
      return !el.hidden && el.offsetParent !== null;
    }) : [];
  }
  function ouvrir(html, depuis, ongletAFocaliser) {
    fermer(false);
    declencheur = depuis || null;
    couche = document.createElement("div");
    couche.className = "couche";
    couche.innerHTML = '<div class="assombri" data-action="fermer"></div>' + html;
    site.appendChild(couche);
    var fiche = site.querySelector(".fiche");
    if (fiche) fiche.inert = true;
    var fenetre = couche.lastElementChild;
    preparer(couche);
    /* Sur téléphone, la fiche est longue : la fenêtre s'ouvre à hauteur de
       ce qu'on vient de toucher, puis la page défile pour la montrer entière. */
    if (mode === "telephone" && depuis) {
      var haut = 0, el = depuis;
      while (el && el !== site) { haut += el.offsetTop; el = el.offsetParent; }
      var h = fenetre.offsetHeight;
      fenetre.style.top = Math.max(12, Math.min(haut - h / 2, site.offsetHeight - h - 12)) + "px";
      try { fenetre.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) { /* vieux navigateur */ }
    }
    var cible = ongletAFocaliser != null
      ? couche.querySelectorAll(".vt-onglets [role='tab']")[ongletAFocaliser]
      : couche.querySelector(".fermer");
    if (cible) cible.focus({ preventScroll: true });
  }
  function fermer(rendreFocus) {
    if (!couche) return;
    couche.remove();
    couche = null;
    var fiche = site.querySelector(".fiche");
    if (fiche) fiche.inert = false;
    if (rendreFocus !== false && declencheur && document.contains(declencheur)) declencheur.focus({ preventScroll: true });
    declencheur = null;
  }

  /* ---------- Le vrai diagnostic, ouvert par la page parente ---------- */
  var packshot = null;
  function preparerPackshot() {
    if (packshot) return packshot;
    packshot = new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        /* /shot attend un JPEG ou un PNG : on redessine le webp en JPEG. */
        var k = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * k);
        c.height = Math.round(img.naturalHeight * k);
        var g = c.getContext("2d");
        g.fillStyle = "#fff";
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        try { resolve(c.toDataURL("image/jpeg", 0.9)); } catch (e) { resolve(undefined); }
      };
      img.onerror = function () { resolve(undefined); };
      img.src = "img/produit.webp";
    });
    return packshot;
  }
  function lancerDiagnostic() {
    if (window.parent === window) return;
    fermer();
    preparerPackshot().then(function (image) {
      try {
        window.parent.postMessage({
          type: "lystes:experience",
          mode: "diagnostic",
          productName: ECLOSE.nom,
          productDescription: ECLOSE.description,
          productImage: image,
          agentName: "Agent Lystes",
          agentAvatar: "/iconeai2.png",
          teamLabel: "Équipe IA Diagnostic",
        }, window.location.origin);
      } catch (e) { /* la page parente n'écoute pas : la fiche reste en place */ }
    });
  }

  /* ---------- Clics et clavier ---------- */
  function agir(el) {
    var action = el.getAttribute("data-action");
    /* Depuis une fenêtre déjà ouverte, on garde l'élément d'origine. */
    var origine = couche && couche.contains(el) ? declencheur : el;
    if (action === "fermer") fermer();
    else if (action === "diagnostic") lancerDiagnostic();
    else if (action === "pourquoi") ouvrir(modaleDiagnostic(), el);
    else if (action === "avis") ouvrir(modaleVoirTout(0), origine);
    else if (action === "tout") {
      var n = +el.getAttribute("data-onglet") || 0;
      /* Un onglet de la fenêtre garde le focus sur l'onglet choisi. */
      ouvrir(modaleVoirTout(n), origine, el.closest(".vt-onglets") ? n : null);
    }
  }
  site.addEventListener("click", function (e) {
    var el = e.target.closest("[data-action]");
    if (el && site.contains(el)) agir(el);
  });
  site.addEventListener("keydown", function (e) {
    var el = e.target.closest("[data-action]");
    /* Les flèches parcourent les onglets de la fenêtre « Voir tout ». */
    if (el && el.closest(".vt-onglets") && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      e.preventDefault();
      var n = (+el.getAttribute("data-onglet") + (e.key === "ArrowRight" ? 1 : 2)) % 3;
      ouvrir(modaleVoirTout(n), declencheur, n);
      return;
    }
    if (e.key !== "Enter" && e.key !== " ") return;
    if (!el || e.target !== el) return;
    e.preventDefault();
    agir(el);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { fermer(); return; }
    /* La tabulation tourne dans la fenêtre ouverte. */
    if (e.key !== "Tab" || !couche) return;
    var liste = focusables();
    if (!liste.length) return;
    var premier = liste[0], dernier = liste[liste.length - 1];
    if (e.shiftKey && (document.activeElement === premier || !couche.contains(document.activeElement))) {
      e.preventDefault(); dernier.focus();
    } else if (!e.shiftKey && (document.activeElement === dernier || !couche.contains(document.activeElement))) {
      e.preventDefault(); premier.focus();
    }
  });

  function preparer(racine) {
    racine.querySelectorAll("[data-action]").forEach(function (el) {
      /* Le voile et la flèche doublent une autre commande : pas d'arrêt de tabulation. */
      if (el.classList.contains("assombri") || el.getAttribute("aria-hidden") === "true") return;
      var onglet = !!el.closest(".vt-onglets");
      cliquable(el, onglet ? "tab" : "button");
      if (onglet) {
        var actif = el.classList.contains("actif");
        el.setAttribute("aria-selected", actif ? "true" : "false");
        el.setAttribute("tabindex", actif ? "0" : "-1");
      }
    });
  }

  function brancher() {
    preparer(site);
    var t = site.querySelector(".tournant");
    if (t) tour = faireTourner(t);
    var c = site.querySelector(".fiche .chat");
    if (c) dialogue = jouerConversation(c);
  }

  rendre();
  /* Le paquet de l'essaim se charge dès l'ouverture, hors du chemin critique. */
  if (!VUE_CHAT && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) setTimeout(chargerEssaim, 600);
  window.addEventListener("lh-conversation", function (e) {
    var d = e.detail;
    if (!d || d.id === scenarioLanding || !Array.isArray(d.messages) || d.messages.length < 2) return;
    scenarioLanding = d.id;
    conversationLanding = d.messages;
    var pilule = site.querySelector(".lh-pilule-avant-apres");
    if (pilule) pilule.textContent = d.id === "veste" ? "Essayage photo" : "Avant/Après";
    if (dialogue) dialogue.arreter();
    var c = site.querySelector(".fiche .chat");
    var fil = c && c.querySelector(".fil");
    if (fil) fil.replaceChildren();
    if (c) dialogue = jouerConversation(c);
    ajuster();
  });
  window.addEventListener("resize", rendre);
  /* La hauteur bouge quand les polices et les images arrivent. */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajuster);
  window.addEventListener("load", ajuster);
  if (window.ResizeObserver) new ResizeObserver(ajuster).observe(site);
})();
