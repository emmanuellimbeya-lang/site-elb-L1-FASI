/* =====================================================
   generateur.js : espace du CP
   1) code d'accès  2) compte Gmail  3) publication directe
   (utilise aussi data.js et script.js)
   ===================================================== */

const CODE_PAR_DEFAUT = "12345678";
const CLE_CODE = "cp_code";
const CLE_EMAIL = "cp_email";
const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";

const $ = id => document.getElementById(id);

/* ---------- Stockage (protégé : peut échouer en navigation privée) ---------- */
function lire(cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } }
function ecrire(cle, v) { try { localStorage.setItem(cle, v); return true; } catch (e) { return false; } }

/* Empreinte du code : le code n'est jamais stocké en clair.
   Attention : ce n'est qu'une barrière d'affichage, pas une vraie sécurité. */
function empreinte(texte) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < texte.length; i++) {
    const c = texte.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

// Affiche un message sous un champ (ok = vert, sinon rouge)
function dire(id, texte, ok) {
  const p = $(id);
  p.textContent = texte;
  p.className = "msg " + (ok ? "ok" : "ko");
  p.hidden = false;
}

function copier(texte, bouton, libelle) {
  const ok = () => { bouton.textContent = "Copié ✓"; setTimeout(() => { bouton.textContent = libelle; }, 2000); };
  if (navigator.clipboard) navigator.clipboard.writeText(texte).then(ok, () => alert("Copie manuelle : sélectionne le texte."));
  else alert("Copie manuelle : sélectionne le texte.");
}

/* ---------- 1) Code d'accès ---------- */
let tentatives = 0;
let bloqueJusqua = 0;

function codeValide(saisie) {
  const stocke = lire(CLE_CODE);
  return stocke ? empreinte("cp-upc:" + saisie) === stocke : saisie === CODE_PAR_DEFAUT;
}

function entrer() {
  const reste = bloqueJusqua - Date.now();
  if (reste > 0) {
    dire("erreur-code", "Trop d'essais. Réessaie dans " + Math.ceil(reste / 1000) + " secondes.", false);
    return;
  }
  if (codeValide($("code-acces").value)) {
    tentatives = 0;
    try { sessionStorage.setItem("cp_ok", "1"); } catch (e) {}
    deverrouiller();
  } else {
    tentatives++;
    if (tentatives >= 5) { bloqueJusqua = Date.now() + 30000; tentatives = 0; }
    dire("erreur-code", "Code incorrect.", false);
  }
}

function deverrouiller() {
  $("ecran-code").hidden = true;
  $("ecran-cp").hidden = false;
  $("code-acces").value = "";
  majAlerteCode();
  preparerAuth(); // rétablit la connexion Google si elle existe déjà
}

function verrouiller() {
  try { sessionStorage.removeItem("cp_ok"); } catch (e) {}
  $("ecran-cp").hidden = true;
  $("ecran-code").hidden = false;
}

function majAlerteCode() {
  $("alerte-code").hidden = !!lire(CLE_CODE);
}

function changerCode() {
  const a = $("nouveau-code").value;
  const b = $("confirmer-code").value;
  if (a.length < 6) return dire("msg-code", "Le code doit avoir au moins 6 caractères.", false);
  if (a === CODE_PAR_DEFAUT) return dire("msg-code", "Choisis un code différent du code par défaut.", false);
  if (a !== b) return dire("msg-code", "Les deux codes ne sont pas identiques.", false);
  if (!ecrire(CLE_CODE, empreinte("cp-upc:" + a))) return dire("msg-code", "Impossible d'enregistrer le code sur cet appareil.", false);
  $("nouveau-code").value = "";
  $("confirmer-code").value = "";
  dire("msg-code", "Code enregistré ✓ Utilise-le à ta prochaine connexion.", true);
  majAlerteCode();
}

/* ---------- 2) Compte Gmail ---------- */
let utilisateur = null;
let authEcoute = false;

function emailEnregistre() { return (lire(CLE_EMAIL) || "").trim().toLowerCase(); }

function texteRegles(email) {
  return "rules_version = '2';\n" +
    "service cloud.firestore {\n" +
    "  match /databases/{database}/documents {\n" +
    "    match /infos/{id} {\n" +
    "      allow read: if true;\n" +
    "      allow create, delete: if request.auth != null\n" +
    "        && request.auth.token.email == \"" + (email || "TON.ADRESSE@gmail.com") + "\"\n" +
    "        && request.auth.token.email_verified == true;\n" +
    "      allow update: if false;\n" +
    "    }\n" +
    "  }\n" +
    "}";
}

function majCompte() {
  const email = emailEnregistre();
  $("email-cp").value = email;
  $("regles").textContent = texteRegles(email);
  if (utilisateur) {
    dire("statut-compte", "Connecté avec " + utilisateur.email + " ✓", true);
  } else {
    dire("statut-compte", email ? "Gmail enregistré : " + email + ". Pas encore connecté." : "Aucun Gmail enregistré.", false);
  }
  $("connexion").hidden = !!utilisateur;
  $("deconnexion").hidden = !utilisateur;
}

function enregistrerEmail() {
  const email = $("email-cp").value.trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@(gmail|googlemail)\.com$/.test(email)) {
    return dire("statut-compte", "Écris une adresse Gmail valide (ex. nom@gmail.com).", false);
  }
  if (!ecrire(CLE_EMAIL, email)) return dire("statut-compte", "Impossible d'enregistrer sur cet appareil.", false);
  if (utilisateur && utilisateur.email.toLowerCase() !== email) firebase.auth().signOut();
  majCompte();
}

// Charge Firebase (app + base + connexion). Renvoie false si pas configuré.
async function preparerAuth() {
  if (!(await initialiserCloud())) return false;
  if (!firebase.auth) await chargerScript(SDK + "firebase-auth-compat.js");
  if (!authEcoute) {
    authEcoute = true;
    firebase.auth().onAuthStateChanged(u => {
      utilisateur = u && u.email && u.email.toLowerCase() === emailEnregistre() ? u : null;
      majCompte();
    });
  }
  return true;
}

async function connecter() {
  const email = emailEnregistre();
  if (!email) return dire("statut-compte", "Enregistre d'abord ton adresse Gmail.", false);
  try {
    if (!(await preparerAuth())) {
      return dire("statut-compte", "La mise en ligne n'est pas configurée : remplis FIREBASE_CONFIG dans data.js.", false);
    }
    const fournisseur = new firebase.auth.GoogleAuthProvider();
    fournisseur.setCustomParameters({ login_hint: email });
    const res = await firebase.auth().signInWithPopup(fournisseur);
    if (res.user.email.toLowerCase() !== email) {
      await firebase.auth().signOut();
      dire("statut-compte", "Ce compte Google n'est pas celui enregistré (" + email + ").", false);
    }
  } catch (e) {
    dire("statut-compte", "Connexion impossible : " + e.message, false);
  }
}

async function deconnecter() {
  if (await preparerAuth()) await firebase.auth().signOut();
}

/* ---------- 3) Publication ---------- */
const champDate = $("date");
const champCours = $("cours");

function remplirCours() {
  champCours.innerHTML = "";
  if (!champDate.value) return;
  const d = new Date(champDate.value + "T12:00:00");
  const jour = d.getDay() === 0 ? 7 : d.getDay();
  const cours = COURS.filter(c => c.jour === jour).sort((a, b) => a.creneau - b.creneau);

  if (cours.length === 0) {
    const o = el("option", "", "Aucun cours prévu ce jour");
    o.value = "";
    champCours.append(o);
    return;
  }
  cours.forEach(c => {
    const o = el("option", "", "Cours " + c.creneau + " (" + horaire(c) + ") · " + c.intitule);
    o.value = c.id;
    champCours.append(o);
  });
}

// Tenue et PC : seulement si la séance est maintenue
function majBlocs() {
  const statut = document.querySelector('input[name="statut"]:checked').value;
  $("bloc-pc").hidden = statut !== "maintenue";
  $("bloc-tenue").hidden = statut !== "maintenue";
}

function heureActuelle() {
  const n = new Date();
  return String(n.getHours()).padStart(2, "0") + "h" + String(n.getMinutes()).padStart(2, "0");
}

// Lit le formulaire et renvoie l'info prête à publier (ou null)
function lireFormulaire() {
  if (!champCours.value) {
    dire("msg-publier", "Choisis une date où un cours est prévu.", false);
    return null;
  }
  const statut = document.querySelector('input[name="statut"]:checked').value;
  const tenue = document.querySelector('input[name="tenue"]:checked').value;
  const pc = document.querySelector('input[name="pc"]:checked').value;

  const info = {
    coursId: Number(champCours.value),
    date: champDate.value,
    publie: heureActuelle(),
    statut: statut
  };
  if (statut === "maintenue" && tenue !== "rien") info.tenue = tenue === "true";
  if (statut === "maintenue" && pc !== "rien") info.pc = pc === "true";
  info.message = $("message").value.trim();
  return info;
}

// Secours : la ligne à coller dans data.js
function ligneDepuis(d) {
  let l = "{ coursId: " + d.coursId + ", date: " + JSON.stringify(d.date) +
    ", publie: " + JSON.stringify(d.publie) + ", statut: " + JSON.stringify(d.statut);
  if ("tenue" in d) l += ", tenue: " + d.tenue;
  if ("pc" in d) l += ", pc: " + d.pc;
  return l + ", message: " + JSON.stringify(d.message) + " },";
}

async function publier() {
  const info = lireFormulaire();
  if (!info) return;
  const bouton = $("publier");
  bouton.disabled = true;
  try {
    if (!(await preparerAuth())) {
      // Mise en ligne non configurée : on garde l'ancienne méthode
      $("code").textContent = ligneDepuis(info);
      $("resultat").hidden = false;
      dire("msg-publier", "Mise en ligne pas encore configurée : copie la ligne ci-dessous dans data.js.", false);
      return;
    }
    if (!utilisateur) {
      dire("msg-publier", "Connecte-toi d'abord avec ton Gmail (section « Mon compte »).", false);
      return;
    }
    await firebase.firestore().collection("infos").add(
      Object.assign({}, info, { creeLe: firebase.firestore.FieldValue.serverTimestamp() }));
    $("resultat").hidden = true;
    dire("msg-publier", "Info publiée ✓ Les étudiants la voient en rechargeant la page.", true);
  } catch (e) {
    dire("msg-publier", "Échec de la publication : " + e.message, false);
  } finally {
    bouton.disabled = false;
  }
}

/* ---------- Démarrage ---------- */
$("entrer").addEventListener("click", entrer);
$("code-acces").addEventListener("keydown", e => { if (e.key === "Enter") entrer(); });
$("changer-code").addEventListener("click", changerCode);
$("enregistrer-email").addEventListener("click", enregistrerEmail);
$("connexion").addEventListener("click", connecter);
$("deconnexion").addEventListener("click", deconnecter);
$("copier-regles").addEventListener("click", () => copier($("regles").textContent, $("copier-regles"), "Copier les règles"));
$("copier").addEventListener("click", () => copier($("code").textContent, $("copier"), "Copier la ligne"));
$("verrouiller").addEventListener("click", verrouiller);
$("publier").addEventListener("click", publier);

champDate.value = enIso(new Date());
champDate.addEventListener("change", remplirCours);
document.querySelectorAll('input[name="statut"]').forEach(r => r.addEventListener("change", majBlocs));

remplirCours();
majBlocs();
majCompte();

try { if (sessionStorage.getItem("cp_ok") === "1") deverrouiller(); } catch (e) {}