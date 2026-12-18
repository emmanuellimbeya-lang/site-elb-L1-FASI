/* =====================================================
   data.js : toutes les données du portail
   Le CP ne modifie QUE ce fichier.
   Attention aux virgules et aux guillemets !
   ===================================================== */

/* Les 2 créneaux de la journée */
const CRENEAUX = {
  1: "08h–12h",   // Cours 1 (pause de 12h à 13h)
  2: "13h–17h"    // Cours 2
};

/* Horaires du samedi (différents des autres jours, sans pause à midi) */
const CRENEAUX_SAMEDI = {
  1: "08h–11h",
  2: "11h05–12h35"
};

/* Emploi du temps fixe.
   jour : 1 = lundi, 2 = mardi, 3 = mercredi, 4 = jeudi, 5 = vendredi, 6 = samedi
   creneau : 1 (premier cours) ou 2 (deuxième cours) */
/* Exemple de semaine complète : remplace par ton vrai emploi du temps */
const COURS = [
  { id: 5,  intitule: "Langage de programmation",             prof: "Prof. KUTANGILA (Doyen)",    jour: 1, creneau: 1, salle: "L1 FASI"  },
  { id: 6,  intitule: "Logique mathematique et structures algebriques",      prof: "Prof. TSASA",  jour: 1, creneau: 2, salle: "L1 FASI" },
  { id: 1,  intitule: "IRS (anciennement Python)",                prof: "Prof. REAGAN",  jour: 2, creneau: 1, salle: "A12" },
  { id: 2,  intitule: "Mathematique pour l'ingenieur informaticien",         prof: "Prof. KAPENGA",  jour: 2, creneau: 2, salle: "L1 FASI"  },
  { id: 3,  intitule: "Anglais", prof: "Prof. ILALAKOY",   jour: 3, creneau: 1, salle: "L1 FASI" },
  { id: 4,  intitule: "Valeurs, principes et symboles de la republique et ethique",            prof: "CT. Tshibola", jour: 3, creneau: 2, salle: "L1 FASI"  },
  { id: 7,  intitule: "Langage de programmation Python",         prof: "Prof. KUTANGILA (Doyen)",   jour: 4, creneau: 1, salle: "L1 FASI"  },
  { id: 8,  intitule: "Francais",         prof: "CT. MANZIMU",   jour: 4, creneau: 2, salle: "L1 FASI"  },
  { id: 9,  intitule: "Algorithmique 1",            prof: "Prof. NGOIE",    jour: 5, creneau: 1, salle: "L1 FASI" },
  { id: 10, intitule: "Informatique et bureautique",  prof: "Prof. MAMPUYA",     jour: 5, creneau: 2, salle: "L1 FASI" },
  { id: 11, intitule: "Histoire de la revelation biblique",                 prof: "CT. GBEMA",   jour: 6, creneau: 1, salle:"L1 FASI"  },
  { id: 12, intitule: "Projet-1 (COORDINATION DES PROJETS)",             prof: "Prof. MAMPUYA",  jour: 6, creneau: 2, salle: "L1 FASI"  }
];

/* Les infos publiées par le CP.
   statut  : "maintenue", "annulee" ou "levee"
   tenue   : true (tenue de ville obligatoire), false (non requise) ou retire la ligne
   pc      : true (PC obligatoire), false (PC non requis) ou retire la ligne
   message : phrase libre (optionnelle pour "annulee" et "levee") */
const INFOS = [
  {
    coursId: 1, date: "2026-12-01", publie: "06h45",
    statut: "maintenue", tenue: true, pc: true,
    message: "Le cours a lieu. Apportez la fiche de TP n°3."
  },
  {
    coursId: 2, date: "2026-12-01", publie: "07h10",
    statut: "annulee",
    message: ""
  }
];

/* Documents à télécharger.
   Mets les fichiers PDF dans le dossier docs/ avec le même nom. */
const DOCUMENTS = [
  { coursId: 1, titre: "Syllabus de Langage programation C", fichier: "docs/syllabus-Langage de programmation C.pdf", date: "2026-11-20" },
  { coursId: 1, titre: "TP n°3 : les boucles", fichier: "docs/tp3-Langage de programmation C.pdf", date: "2026-11-28" },
  { coursId: 2, titre: "Analyse : chapitre 1", fichier: "docs/analyse-chapitre1.pdf", date: "2026-11-25" }
];

/* Mise en ligne instantanée des infos (Firebase).
   Laisse null tant que tu n'as pas créé ton projet : le site marche comme avant.
   Ensuite remplace null par l'objet donné par Firebase, par exemple :
   const FIREBASE_CONFIG = { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." }; */
const FIREBASE_CONFIG = null;