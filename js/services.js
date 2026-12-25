// ZHFlix : le chemin d'une action à travers les services, d'après le code du projet
// (routes/search.py, routes/favorites.py, routes/suggestions.py, ml/recommender.py)

import { selonLangue } from "./textes.js";

// position en % sur grand écran, puis sur téléphone ; vers = le service voisin, côté API
const SERVICES = {
  navigateur: { nom: "Navigateur", en: "Browser", role: ["la page", "the page"], pos: [8, 50], petit: [17, 8], vers: "nginx", dehors: true },
  nginx: { nom: "Nginx", role: ["porte d'entrée", "front door"], pos: [30, 50], petit: [50, 8], vers: "api" },
  api: { nom: "FastAPI", role: ["l'API", "the API"], pos: [53, 50], petit: [50, 42] },
  tmdb: { nom: "TMDB", role: ["catalogue externe", "outside catalogue"], pos: [53, 90], petit: [83, 8], vers: "api", dehors: true },
  postgres: { nom: "PostgreSQL", role: ["favoris, listes", "favourites, lists"], pos: [88, 9], petit: [18, 67], vers: "api" },
  redis: { nom: "Redis", role: ["mémoire courte", "short-term memory"], pos: [88, 36], petit: [18, 92], vers: "api" },
  elastic: { nom: "Elasticsearch", role: ["recherche", "search"], pos: [88, 63], petit: [80, 67], vers: "api" },
  kafka: { nom: "Kafka", role: ["événements", "events"], pos: [88, 90], petit: [80, 92], vers: "api" },
};
const API = "proxy_pass http://backend:8000";

// chaque étape : le service, l'explication, et la requête ou la ligne de code du projet
const CHEMINS = {
  chercher: [
    ["navigateur", "Vous tapez un titre, même avec une faute.", "You type a title, typos included.",
      "GET /search?q=intersteler"],
    ["nginx", "Nginx reçoit la demande et la passe à l'API.", "Nginx receives the request and hands it to the API.", API],
    ["api", "FastAPI interroge deux sources pour une même recherche.", "FastAPI asks two sources for the same search.",
      "results = await es_search(q)"],
    ["elastic", "Elasticsearch répond d'abord, avec les films qu'il connaît déjà. Il tolère les fautes de frappe.", "Elasticsearch answers first, with the films it already knows. It forgives typos.",
      '"fields": ["title^4", "overview^1", "tagline^2", "genres^1"], "fuzziness": "AUTO"'],
    ["tmdb", "TMDB complète toujours la liste : c'est lui qui donne accès aux 800 000 titres.", "TMDB always completes the list: that is where the 800,000 titles come from.",
      "GET https://api.themoviedb.org/3/search/movie"],
    ["elastic", "Les films découverts entrent dans l'index, qui s'enrichit à chaque recherche.", "Newly found films join the index, which grows with every search.",
      "await index_bulk(tmdb_results)"],
    ["navigateur", "Les deux listes arrivent fusionnées, sans doublon.", "Both lists arrive merged, with no duplicates.",
      '{"results": […], "source": "combined", "count": …}'],
  ],
  favori: [
    ["navigateur", "Vous ajoutez Interstellar à vos favoris.", "You add Interstellar to your favourites.", "POST /favorites/157336"],
    ["nginx", "Nginx reçoit la demande et la passe à l'API.", "Nginx receives the request and hands it to the API.", API],
    ["api", "FastAPI vérifie que le film n'y est pas déjà.", "FastAPI checks that the film isn't there already.",
      'raise HTTPException(409, "Already in favorites")'],
    ["postgres", "PostgreSQL enregistre le favori.", "PostgreSQL stores the favourite.",
      "db.add(Favorite(user_id=1, movie_id=157336))"],
    ["kafka", "Un événement part dans Kafka. Un autre service pourrait s'y abonner sans qu'on touche à l'API.", "An event goes to Kafka. Another service could subscribe to it without touching the API.",
      '{"action": "favorite_added", "user_id": 1, "movie_id": 157336}'],
    ["navigateur", "La page confirme l'ajout.", "The page confirms.", '201 {"status": "added", "movie_id": 157336}'],
  ],
  reco: [
    ["navigateur", "Vous ouvrez « Parce que vous avez aimé ».", "You open “Because you liked”.", "GET /suggestions?mode=favorites"],
    ["nginx", "Nginx reçoit la demande et la passe à l'API.", "Nginx receives the request and hands it to the API.", API],
    ["postgres", "PostgreSQL donne vos favoris, vos films vus et votre liste à voir.", "PostgreSQL returns your favourites, the films you have seen and your watchlist.",
      "select(Favorite).where(Favorite.user_id == USER_ID)"],
    ["redis", "Même question il y a moins de 10 minutes ? La réponse sort directement de Redis.", "Same question less than 10 minutes ago? The answer comes straight out of Redis.",
      "GET suggestions:favorites:user:1:157336_286217"],
    ["api", "Sinon, vos 10 derniers favoris deviennent des vecteurs, et leur moyenne décrit vos goûts.", "If not, your last 10 favourites become vectors, and their average describes your taste.",
      "user_profile = average_embeddings(embeddings)"],
    ["elastic", "Elasticsearch cherche les films dont le vecteur est le plus proche de cette moyenne.", "Elasticsearch looks for the films whose vectors are closest to that average.",
      '"knn": {"field": "embedding", "query_vector": user_profile, "num_candidates": 150}'],
    ["redis", "Redis garde le résultat 10 minutes.", "Redis keeps the result for 10 minutes.",
      "SETEX suggestions:favorites:user:1:157336_286217 600"],
    ["navigateur", "20 films s'affichent, sans ceux que vous avez déjà vus ou mis de côté.", "20 films show up, minus the ones you have already seen or saved.",
      '{"suggestions": […], "source": "ml_knn", "label": "Parce que vous avez aimé"}'],
  ],
};

/** Les services traversés pour aller de a à b : on remonte vers l'API, puis on redescend. */
export function trajet(a, b) {
  const chaine = (s) => (SERVICES[s].vers ? [s, ...chaine(SERVICES[s].vers)] : [s]);
  const aller = chaine(a);
  const retour = chaine(b);
  while (aller.length > 1 && retour.length > 1 && aller.at(-2) === retour.at(-2)) {
    aller.pop();
    retour.pop();
  }
  return [...aller, ...retour.reverse().slice(1)];
}

export function demarrerServices() {
  const plan = document.getElementById("plan");
  const fil = document.getElementById("fil");
  const etapes = document.getElementById("etapes");
  const onglets = [...document.querySelectorAll("#demo-services [data-action]")];
  const etroit = window.matchMedia("(max-width: 640px), (min-width: 861px) and (max-width: 1100px)");
  const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let action = "chercher";
  let etape = 3;
  let anglais = 0;
  let minuteur = 0;

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");
  const lignes = Object.entries(SERVICES).filter(([, s]) => s.vers).map(([a, { vers: b }]) => {
    const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
    svg.append(l);
    return { a, b, l };
  });
  const paquet = document.createElement("i");
  paquet.className = "paquet";
  plan.append(svg, paquet);
  const blocs = {};
  for (const [cle, s] of Object.entries(SERVICES)) {
    const el = document.createElement("div");
    el.className = `service${s.dehors ? " dehors" : ""}`;
    el.append(document.createElement("b"), document.createElement("small"));
    plan.append(el);
    blocs[cle] = el;
  }

  const pos = (cle) => (etroit.matches ? SERVICES[cle].petit : SERVICES[cle].pos);
  function placer() {
    for (const [cle, el] of Object.entries(blocs)) {
      const [x, y] = pos(cle);
      el.style.left = `${x}%`;
      el.style.top = `${y}%`;
    }
    for (const { a, b, l } of lignes) {
      const [x1, y1] = pos(a);
      const [x2, y2] = pos(b);
      for (const [k, v] of Object.entries({ x1, y1, x2, y2 })) l.setAttribute(k, v);
    }
  }

  function montrer(avant = null) {
    const chemin = CHEMINS[action];
    const ici = chemin[etape][0];
    const passes = new Set([ici]);
    for (let i = 1; i <= etape; i++) for (const s of trajet(chemin[i - 1][0], chemin[i][0])) passes.add(s);
    for (const [cle, el] of Object.entries(blocs)) {
      el.classList.toggle("vu", passes.has(cle));
      el.classList.toggle("ici", ici === cle);
    }
    for (const { a, b, l } of lignes) l.classList.toggle("faite", passes.has(a) && passes.has(b));
    [...etapes.children].forEach((li, i) => {
      if (i === etape) li.firstChild.setAttribute("aria-current", "step");
      else li.firstChild.removeAttribute("aria-current");
    });
    fil.textContent = chemin[etape][3];
    if (avant && avant !== ici && !calme) {
      const points = trajet(avant, ici).map(pos).map(([x, y]) => ({ left: `${x}%`, top: `${y}%`, opacity: 1 }));
      paquet.animate(points, { duration: 280 * (points.length - 1), easing: "ease-in-out" });
    }
  }
  function allerA(i) {
    const avant = CHEMINS[action][etape][0];
    etape = i;
    montrer(avant);
  }

  function remplir() {
    for (const [cle, el] of Object.entries(blocs)) {
      const { nom, en, role } = SERVICES[cle];
      el.firstChild.textContent = anglais ? en ?? nom : nom;
      el.lastChild.textContent = role[anglais];
    }
    etapes.replaceChildren(...CHEMINS[action].map(([, ...texte], i) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      const s = document.createElement("span");
      s.textContent = texte[anglais];
      b.append(s);
      b.addEventListener("click", () => {
        clearInterval(minuteur);
        allerA(i);
      });
      li.append(b);
      return li;
    }));
    montrer();
  }

  for (const o of onglets) {
    o.addEventListener("click", () => {
      action = o.dataset.action;
      for (const p of onglets) p.setAttribute("aria-pressed", String(p === o));
      clearInterval(minuteur);
      etape = calme ? CHEMINS[action].length - 1 : 0;
      remplir();
      if (calme) return;
      minuteur = setInterval(() => {
        allerA(etape + 1);
        if (etape >= CHEMINS[action].length - 1) clearInterval(minuteur);
      }, 1700);
    });
  }
  etroit.addEventListener("change", placer);
  placer();
  selonLangue((l) => {
    anglais = l === "en" ? 1 : 0;
    remplir();
  });
}
