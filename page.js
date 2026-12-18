/* =====================================================
   pages.js : emploi du temps, archives, documents
   (utilise aussi les fonctions de script.js)
   ===================================================== */

const JOURS_NOMS = ["", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

function dateLongue(iso) {
  const d = new Date(iso + "T12:00:00");
  const t = d.toLocaleDateString("fr-FR",
    { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function remplirListeCours(select) {
  COURS.forEach(c => {
    const o = el("option", "", c.intitule);
    o.value = c.id;
    select.append(o);
  });
}

/* ---------- Emploi du temps ---------- */
function afficherEmploiDuTemps() {
  const corps = document.getElementById("corps-emploi");
  if (!corps) return;
  const aujourdhui = numeroJour(new Date());

  for (let j = 1; j <= 6; j++) {
    const tr = el("tr", j === aujourdhui ? "aujourdhui" : "");
    const th = el("th", "", JOURS_NOMS[j]);
    th.setAttribute("scope", "row");
    tr.append(th);

    [1, 2].forEach(creneau => {
      const td = el("td");
      const c = COURS.find(x => x.jour === j && x.creneau === creneau);
      if (c) {
        td.append(el("strong", "", c.intitule),
                  el("span", "detail", c.prof + " · Salle " + c.salle));
        if (j === 6) td.append(el("span", "detail", "Horaire : " + horaire(c)));
      } else {
        td.append(el("span", "detail", "—"));
      }
      tr.append(td);
    });
    corps.append(tr);
  }
}

/* ---------- Archives ---------- */
function afficherArchives() {
  const liste = document.getElementById("liste-archives");
  if (!liste) return;

  const selCours = document.getElementById("filtre-cours");
  const selStatut = document.getElementById("filtre-statut");
  const champ = document.getElementById("recherche");
  const compteur = document.getElementById("compteur");
  remplirListeCours(selCours);

  function dessiner() {
    const mot = champ.value.trim().toLowerCase();

    const resultats = INFOS.filter(info => {
      const cours = COURS.find(c => c.id === info.coursId);
      if (!cours) return false;
      if (selCours.value && String(info.coursId) !== selCours.value) return false;
      if (selStatut.value && info.statut !== selStatut.value) return false;
      if (mot) {
        const texte = (cours.intitule + " " + cours.prof + " " + cours.salle + " " +
          (info.message || "") + " " + (STATUTS[info.statut] || { texte: "" }).texte).toLowerCase();
        if (!texte.includes(mot)) return false;
      }
      return true;
    }).sort((a, b) => (b.date + (b.publie || "")).localeCompare(a.date + (a.publie || "")));

    liste.innerHTML = "";
    compteur.textContent = resultats.length + (resultats.length > 1 ? " infos trouvées" : " info trouvée");

    if (resultats.length === 0) {
      liste.append(el("p", "vide", "Aucune info ne correspond à ta recherche."));
      return;
    }

    let derniereDate = "";
    resultats.forEach(info => {
      const cours = COURS.find(c => c.id === info.coursId);
      if (info.date !== derniereDate) {
        liste.append(el("h2", "jour-titre", dateLongue(info.date)));
        derniereDate = info.date;
      }
      liste.append(creerCarte(cours, info, dateLongue(info.date), true));
    });
  }

  champ.addEventListener("input", dessiner);
  selCours.addEventListener("change", dessiner);
  selStatut.addEventListener("change", dessiner);
  dessiner();
}

/* ---------- Documents ---------- */
function afficherDocuments() {
  const liste = document.getElementById("liste-documents");
  if (!liste) return;

  const sel = document.getElementById("filtre-doc");
  remplirListeCours(sel);

  function dessiner() {
    const docs = DOCUMENTS
      .filter(d => !sel.value || String(d.coursId) === sel.value)
      .sort((a, b) => b.date.localeCompare(a.date));

    liste.innerHTML = "";
    if (docs.length === 0) {
      liste.append(el("p", "vide", "Aucun document pour ce cours pour l'instant."));
      return;
    }
    docs.forEach(d => {
      const cours = COURS.find(c => c.id === d.coursId);
      const carte = el("article", "annonce");
      carte.append(el("h3", "", d.titre));
      carte.append(el("p", "infos",
        (cours ? cours.intitule : "Général") + " · ajouté le " + dateLongue(d.date)));
      const pied = el("div", "annonce-pied");
      pied.append(el("span", "", ""));
      const lien = el("a", "bouton-lien", "Télécharger");
      lien.href = d.fichier;
      lien.setAttribute("download", "");
      pied.append(lien);
      carte.append(pied);
      liste.append(carte);
    });
  }

  sel.addEventListener("change", dessiner);
  dessiner();
}

chargerInfosCloud().then(() => {
  afficherEmploiDuTemps();
  afficherArchives();
  afficherDocuments();
});