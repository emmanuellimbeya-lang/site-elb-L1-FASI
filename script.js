/* =====================================================
   script.js : affiche les infos du jour à partir de data.js
   ===================================================== */

/* Libellés et styles de chaque statut */
const STATUTS = {
  maintenue: { texte: "Séance maintenue", classe: "maintenu",
               phrase: "" },
  annulee:   { texte: "Séance annulée", classe: "annule",
               phrase: "La séance a été annulée pour aujourd'hui." },
  levee:     { texte: "Séance levée", classe: "reporte",
               phrase: "Le professeur a levé la séance." }
};

/* ---------- Outils ---------- */

// Crée un élément (textContent évite d'injecter du HTML par erreur)
function el(balise, classe, texte) {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}

// Date locale au format AAAA-MM-JJ
function enIso(d) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const j = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + m + "-" + j;
}

// Date du jour. Pour tester : index.html?date=2026-12-01
function dateAffichee() {
  const param = new URLSearchParams(location.search).get("date");
  if (param && /^\d{4}-\d{2}-\d{2}$/.test(param)) {
    return new Date(param + "T12:00:00");
  }
  return new Date();
}

// Horaire d'un cours : celui du samedi ou celui des autres jours
function horaire(cours) {
  return (cours.jour === 6 ? CRENEAUX_SAMEDI : CRENEAUX)[cours.creneau];
}

// Jour de la semaine : 1 = lundi ... 7 = dimanche
function numeroJour(d) {
  return d.getDay() === 0 ? 7 : d.getDay();
}

/* ---------- Construction d'une carte ---------- */

function creerCarte(cours, info, dateTexte, archive) {
  const style = info
    ? (STATUTS[info.statut] || { texte: "Statut inconnu", classe: "aucune", phrase: "" })
    : { texte: "Pas encore d'info", classe: "aucune", phrase: "" };

  const carte = el("article", "annonce " + style.classe);

  const tete = el("div", "annonce-tete");
  tete.append(el("h3", "", cours.intitule), el("span", "statut", style.texte));
  carte.append(tete);

  carte.append(el("p", "infos",
    "Cours " + cours.creneau + " · " + horaire(cours) +
    " · Salle " + cours.salle + " · " + cours.prof));

  // Message : celui du CP, sinon la phrase standard du statut
  let message = "Aucune info du CP pour ce cours. Le cours est prévu normalement.";
  if (info) message = info.message || style.phrase;
  if (archive) message = message.replace("aujourd'hui", "ce jour-là");
  if (message) carte.append(el("p", "message", message));

  // Consignes (seulement si la séance a lieu)
  if (info && info.statut === "maintenue") {
    const liste = el("ul", "consignes");
    liste.setAttribute("aria-label", "Consignes");
    if (info.tenue === true)  liste.append(el("li", "oui", "Tenue de ville obligatoire"));
    if (info.tenue === false) liste.append(el("li", "non", "Tenue de ville non requise"));
    if (info.pc === true)  liste.append(el("li", "oui", "PC obligatoire"));
    if (info.pc === false) liste.append(el("li", "non", "PC non requis"));
    if (liste.children.length > 0) carte.append(liste);
  }

  // Pied : heure de publication + partage WhatsApp
  const pied = el("div", "annonce-pied");
  pied.append(el("span", "", info && info.publie ? "Publié à " + info.publie : ""));

  if (info) {
    const texteWa = "📢 " + cours.intitule + " (" + dateTexte + ", " +
      horaire(cours) + ") : " + style.texte + "." + (message ? " " + message : "");
    const lien = el("a", "whatsapp", "Partager sur WhatsApp");
    lien.href = "https://wa.me/?text=" + encodeURIComponent(texteWa);
    lien.target = "_blank";
    lien.rel = "noopener";
    pied.append(lien);
  }
  carte.append(pied);
  return carte;
}

/* ---------- Page d'accueil ---------- */

/* Vérifie data.js et renvoie la liste des erreurs trouvées */
function verifierDonnees() {
  const p = [];
  COURS.forEach(c => {
    if (!(c.jour >= 1 && c.jour <= 6)) p.push("Cours « " + c.intitule + " » : jour invalide (1 à 6).");
    if (!CRENEAUX[c.creneau]) p.push("Cours « " + c.intitule + " » : créneau invalide (1 ou 2).");
  });
  INFOS.forEach((x, i) => {
    const n = "Info n°" + (i + 1);
    if (!COURS.find(c => c.id === x.coursId)) p.push(n + " : coursId " + x.coursId + " absent de COURS.");
    if (!STATUTS[x.statut]) p.push(n + " : statut « " + x.statut + " » inconnu (maintenue, annulee ou levee).");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(x.date || "")) p.push(n + " : date invalide (format AAAA-MM-JJ).");
  });
  return p;
}

function creerAlerte(problemes) {
  const boite = el("div", "alerte");
  boite.setAttribute("role", "alert");
  boite.append(el("strong", "", "Attention : data.js contient des erreurs"));
  const ul = el("ul");
  problemes.forEach(t => ul.append(el("li", "", t)));
  boite.append(ul);
  return boite;
}

function afficherInfosDuJour() {
  const liste = document.getElementById("liste-annonces");
  if (!liste) return; // on n'est pas sur la page d'accueil

  const jour = dateAffichee();
  const iso = enIso(jour);

  // Date en français, première lettre en majuscule
  let dateTexte = jour.toLocaleDateString("fr-FR",
    { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  dateTexte = dateTexte.charAt(0).toUpperCase() + dateTexte.slice(1);
  document.getElementById("date-du-jour").textContent = dateTexte;

  // Cours prévus aujourd'hui, triés par créneau
  const coursDuJour = COURS
    .filter(c => c.jour === numeroJour(jour))
    .sort((a, b) => a.creneau - b.creneau);

  liste.innerHTML = "";

  const problemes = verifierDonnees();
  if (problemes.length > 0) {
    liste.append(creerAlerte(problemes));
    console.warn("Erreurs dans data.js :", problemes);
  }

  if (coursDuJour.length === 0) {
    liste.append(el("p", "vide", "Pas de cours prévu aujourd'hui."));
    document.getElementById("resume").innerHTML = "";
    return;
  }

  const compte = { maintenue: 0, annulee: 0, levee: 0, aucune: 0 };

  coursDuJour.forEach((cours, i) => {
    // Dernière info publiée pour ce cours aujourd'hui
    const infos = INFOS.filter(x => x.coursId === cours.id && x.date === iso);
    const info = infos.length ? infos[infos.length - 1] : null;
    compte[info && STATUTS[info.statut] ? info.statut : "aucune"]++;

    // Pause de midi : pas le samedi
    if (i === 1 && cours.jour !== 6) liste.append(el("p", "pause", "Pause de 12h à 13h"));
    liste.append(creerCarte(cours, info, dateTexte));
  });

  // Résumé du haut (on n'affiche pas les compteurs à zéro)
  const resume = document.getElementById("resume");
  resume.innerHTML = "";
  const pastilles = [
    ["maintenue", "maintenu", n => n + (n > 1 ? " séances maintenues" : " séance maintenue")],
    ["annulee",   "annule",   n => n + (n > 1 ? " séances annulées" : " séance annulée")],
    ["levee",     "reporte",  n => n + (n > 1 ? " séances levées" : " séance levée")],
    ["aucune",    "aucune",   n => n + " sans info"]
  ];
  pastilles.forEach(([cle, classe, texte]) => {
    if (compte[cle] > 0) resume.append(el("span", "pastille " + classe, texte(compte[cle])));
  });
}

/* ---------- Infos publiées en ligne (Firebase) ---------- */

let promesseCloud = null;
let promesseInfos = null;

function chargerScript(src) {
  return new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => ko(new Error("Chargement impossible : " + src));
    document.head.append(s);
  });
}

// Prépare Firebase seulement si FIREBASE_CONFIG est rempli dans data.js
function initialiserCloud() {
  if (!promesseCloud) {
    promesseCloud = (async () => {
      if (typeof FIREBASE_CONFIG === "undefined" || !FIREBASE_CONFIG) return false;
      const base = "https://www.gstatic.com/firebasejs/10.12.2/";
      await chargerScript(base + "firebase-app-compat.js");
      await chargerScript(base + "firebase-firestore-compat.js");
      firebase.initializeApp(FIREBASE_CONFIG);
      return true;
    })().catch(err => { console.warn(err); return false; });
  }
  return promesseCloud;
}

// Ajoute à INFOS les infos publiées par le CP depuis son espace
function chargerInfosCloud() {
  if (!promesseInfos) {
    promesseInfos = (async () => {
      if (!(await initialiserCloud())) return;
      try {
        const lot = await firebase.firestore().collection("infos").orderBy("creeLe").get();
        lot.forEach(d => INFOS.push(d.data()));
      } catch (e) {
        console.warn("Infos en ligne indisponibles :", e);
      }
    })();
  }
  return promesseInfos;
}

chargerInfosCloud().then(afficherInfosDuJour);

/* Ferme le menu quand on revient sur une page (bouton Retour du téléphone) */
window.addEventListener("pageshow", () => {
  const bouton = document.getElementById("menu-toggle");
  if (bouton) bouton.checked = false;
});